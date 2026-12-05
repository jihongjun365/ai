"""Private follow and invitation-only group messaging (SQLite transitional implementation)."""
import time
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, StringConstraints


def initialize_social(c):
    c.execute('''CREATE TABLE IF NOT EXISTS wl_follows (
        follower_id TEXT NOT NULL REFERENCES wl_users(id), followed_id TEXT NOT NULL REFERENCES wl_users(id),
        created_at INTEGER NOT NULL, PRIMARY KEY(follower_id,followed_id), CHECK(follower_id<>followed_id))''')
    c.execute('''CREATE TABLE IF NOT EXISTS wl_groups (
        id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES wl_users(id), name TEXT NOT NULL, created_at INTEGER NOT NULL)''')
    c.execute('''CREATE TABLE IF NOT EXISTS wl_group_members (
        group_id TEXT NOT NULL REFERENCES wl_groups(id), user_id TEXT NOT NULL REFERENCES wl_users(id),
        status TEXT NOT NULL CHECK(status IN ('pending','accepted','rejected','left')), joined_at INTEGER, join_cursor INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(group_id,user_id))''')
    c.execute('''CREATE TABLE IF NOT EXISTS wl_group_messages (
        id TEXT PRIMARY KEY, match_id TEXT NOT NULL REFERENCES wl_groups(id), sender_id TEXT NOT NULL REFERENCES wl_users(id),
        client_id TEXT NOT NULL, body TEXT NOT NULL, body_encrypted INTEGER NOT NULL, created_at INTEGER NOT NULL,
        UNIQUE(match_id,sender_id,client_id))''')
    c.execute('CREATE INDEX IF NOT EXISTS wl_group_messages_room ON wl_group_messages(match_id,created_at,id)')
    if 'join_cursor' not in {row['name'] for row in c.execute('PRAGMA table_info(wl_group_members)')}:
        c.execute('ALTER TABLE wl_group_members ADD COLUMN join_cursor INTEGER NOT NULL DEFAULT 0')


class Follow(BaseModel):
    userId: uuid.UUID
    enabled: bool = Field(strict=True)


class GroupCreate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=80)]
    userIds: list[uuid.UUID] = Field(min_length=1,max_length=9)


class GroupDecision(BaseModel):
    id: uuid.UUID
    action: Literal['accept','reject','leave']


class GroupMessage(BaseModel):
    id: uuid.UUID
    clientId: uuid.UUID
    body: Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=2000)]


def connected(c, user, other):
    if user == other:
        return False
    if c.execute('SELECT 1 FROM wl_user_controls WHERE user_id=? AND disabled=1',(other,)).fetchone():
        return False
    return bool(c.execute("SELECT 1 FROM wl_matches WHERE status='accepted' AND ((owner_id=? AND candidate_id=?) OR (candidate_id=? AND owner_id=?)) UNION ALL SELECT 1 FROM wl_intro_requests WHERE status='accepted' AND ((owner_id=? AND requester_id=?) OR (requester_id=? AND owner_id=?)) LIMIT 1",(user,other,user,other,user,other,user,other)).fetchone())


def create_social_router(db, current_user, require_origin, message_key, encrypt_body, decode_message):
    router=APIRouter(prefix='/api/wenlu/social')

    @router.get('/contacts')
    def contacts(request: Request):
        with db() as c:
            uid=current_user(request,c)['id']
            rows=c.execute("""SELECT u.id, COALESCE(o.name,p.name,'成员') AS name,
                EXISTS(SELECT 1 FROM wl_follows f WHERE f.follower_id=? AND f.followed_id=u.id) AS followed
                FROM wl_users u LEFT JOIN wl_onboarding o ON o.user_id=u.id LEFT JOIN wl_profiles p ON p.user_id=u.id
                WHERE u.id<>? AND NOT EXISTS(SELECT 1 FROM wl_user_controls d WHERE d.user_id=u.id AND d.disabled=1)
                AND (EXISTS(SELECT 1 FROM wl_matches m WHERE m.status='accepted' AND ((m.owner_id=? AND m.candidate_id=u.id) OR (m.candidate_id=? AND m.owner_id=u.id)))
                OR EXISTS(SELECT 1 FROM wl_intro_requests i WHERE i.status='accepted' AND ((i.owner_id=? AND i.requester_id=u.id) OR (i.requester_id=? AND i.owner_id=u.id))))
                ORDER BY name,u.id LIMIT 200""",(uid,uid,uid,uid,uid,uid)).fetchall()
            return JSONResponse([dict(row) for row in rows],headers={'Cache-Control':'no-store'})

    @router.post('/follow')
    def follow(payload:Follow,request:Request):
        require_origin(request)
        with db() as c:
            uid=current_user(request,c)['id']; other=str(payload.userId)
            c.execute('BEGIN IMMEDIATE')
            if payload.enabled:
                if not connected(c,uid,other):
                    raise HTTPException(404,'联系人不可用 / Contact unavailable')
                c.execute('INSERT OR IGNORE INTO wl_follows VALUES(?,?,?)',(uid,other,int(time.time()*1000)))
            else:
                c.execute('DELETE FROM wl_follows WHERE follower_id=? AND followed_id=?',(uid,other))
            return {'ok':True,'enabled':payload.enabled}

    @router.post('/groups')
    def create_group(payload:GroupCreate,request:Request):
        require_origin(request)
        if not message_key():
            raise HTTPException(503,'群聊加密未配置 / Group encryption unavailable')
        invitees=[str(v) for v in payload.userIds]
        if len(set(invitees)) != len(invitees):
            raise HTTPException(400,'成员重复 / Duplicate members')
        with db() as c:
            uid=current_user(request,c)['id']; c.execute('BEGIN IMMEDIATE')
            if not all(connected(c,uid,other) for other in invitees):
                raise HTTPException(400,'只能邀请已同意交流的联系人 / Only accepted contacts can be invited')
            now=int(time.time()*1000); gid=str(uuid.uuid4())
            c.execute('INSERT INTO wl_groups VALUES(?,?,?,?)',(gid,uid,payload.name,now))
            c.execute("INSERT INTO wl_group_members(group_id,user_id,status,joined_at) VALUES(?,?,'accepted',?)",(gid,uid,now))
            for other in invitees:
                c.execute("INSERT INTO wl_group_members(group_id,user_id,status,joined_at) VALUES(?,?,'pending',NULL)",(gid,other))
                c.execute('INSERT INTO wl_notifications(id,user_id,kind,reference_id,created_at) VALUES(?,?,?,?,?)',(str(uuid.uuid4()),other,'group_invite',gid,now))
            return {'id':gid}

    @router.get('/groups')
    def groups(request:Request):
        with db() as c:
            uid=current_user(request,c)['id']
            rows=c.execute("""SELECT g.id,g.name,g.owner_id,g.created_at,m.status,COALESCE(o.name,p.name,'成员') AS owner_name
                FROM wl_group_members m JOIN wl_groups g ON g.id=m.group_id
                LEFT JOIN wl_onboarding o ON o.user_id=g.owner_id LEFT JOIN wl_profiles p ON p.user_id=g.owner_id
                WHERE m.user_id=? AND m.status IN ('pending','accepted') ORDER BY g.created_at DESC LIMIT 100""",(uid,)).fetchall()
            return JSONResponse([dict(row) for row in rows],headers={'Cache-Control':'no-store'})

    @router.post('/groups/decision')
    def decision(payload:GroupDecision,request:Request):
        require_origin(request)
        with db() as c:
            uid=current_user(request,c)['id']; gid=str(payload.id); c.execute('BEGIN IMMEDIATE')
            member=c.execute('SELECT status FROM wl_group_members WHERE group_id=? AND user_id=?',(gid,uid)).fetchone()
            if not member:
                raise HTTPException(404,'群聊不可用 / Group unavailable')
            if member['status']=='pending' and payload.action in ('accept','reject'):
                status={'accept':'accepted','reject':'rejected'}[payload.action]
                cursor=c.execute('SELECT COALESCE(MAX(rowid),0) FROM wl_group_messages WHERE match_id=?',(gid,)).fetchone()[0] if status=='accepted' else 0
                c.execute('UPDATE wl_group_members SET status=?,joined_at=?,join_cursor=? WHERE group_id=? AND user_id=?',(status,int(time.time()*1000) if status=='accepted' else None,cursor,gid,uid))
            elif member['status']=='accepted' and payload.action=='leave':
                c.execute("UPDATE wl_group_members SET status='left' WHERE group_id=? AND user_id=?",(gid,uid))
            else:
                raise HTTPException(409,'操作不可用 / Action unavailable')
            return {'ok':True}

    def membership(c,gid,uid):
        member=c.execute("SELECT join_cursor FROM wl_group_members WHERE group_id=? AND user_id=? AND status='accepted'",(gid,uid)).fetchone()
        if not member:
            raise HTTPException(404,'群聊不可用 / Group unavailable')
        return member

    @router.get('/groups/{group_id}/messages')
    def messages(group_id:uuid.UUID,request:Request):
        with db() as c:
            uid=current_user(request,c)['id']; gid=str(group_id); member=membership(c,gid,uid)
            rows=c.execute('SELECT id,match_id,sender_id,client_id,body,body_encrypted,created_at FROM wl_group_messages WHERE match_id=? AND rowid>? ORDER BY rowid DESC LIMIT 100',(gid,member['join_cursor'])).fetchall()
            result=[]
            for row in reversed(rows):
                item=decode_message(row)
                name=c.execute("SELECT COALESCE(o.name,p.name,'成员') AS name FROM wl_users u LEFT JOIN wl_onboarding o ON o.user_id=u.id LEFT JOIN wl_profiles p ON p.user_id=u.id WHERE u.id=?",(item['sender_id'],)).fetchone()
                item['sender_name']=name['name'] if name else '成员'
                result.append(item)
            return JSONResponse(result,headers={'Cache-Control':'no-store'})

    @router.post('/groups/messages')
    def send(payload:GroupMessage,request:Request):
        require_origin(request)
        if not message_key():
            raise HTTPException(503,'群聊加密未配置 / Group encryption unavailable')
        with db() as c:
            uid=current_user(request,c)['id']; gid=str(payload.id); client_id=str(payload.clientId); c.execute('BEGIN IMMEDIATE')
            membership(c,gid,uid)
            old=c.execute('SELECT id FROM wl_group_messages WHERE match_id=? AND sender_id=? AND client_id=?',(gid,uid,client_id)).fetchone()
            if old:
                return {'id':old['id']}
            ciphertext,encrypted=encrypt_body(payload.body,gid,uid,client_id)
            mid=str(uuid.uuid4())
            c.execute('INSERT INTO wl_group_messages VALUES(?,?,?,?,?,?,?)',(mid,gid,uid,client_id,ciphertext,encrypted,int(time.time()*1000)))
            return {'id':mid}

    return router
