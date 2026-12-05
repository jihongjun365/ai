"""Member notification and support endpoints, owned by the API service."""
import time
import os
import json
import hashlib
import secrets
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, StringConstraints


class NotificationId(BaseModel):
    id: uuid.UUID


class SupportRequest(BaseModel):
    kind: Literal['report', 'deletion']
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class Feedback(BaseModel):
    id: uuid.UUID
    verdict: Literal['helpful', 'continue', 'not_fit', 'not_completed']


class ConsentId(BaseModel):
    id: uuid.UUID
    consent: Literal[True]


class Outcome(BaseModel):
    id: uuid.UUID
    outcome: Literal['completed', 'not_completed']


def create_member_router(db, current_user, require_origin):
    router = APIRouter(prefix='/api/wenlu')

    @router.get('/notifications')
    def notifications(request: Request):
        with db() as connection:
            user = current_user(request, connection)
            rows = connection.execute('SELECT id,kind,reference_id,created_at,read_at FROM wl_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100', (user['id'],)).fetchall()
            return JSONResponse([dict(row) for row in rows], headers={'Cache-Control':'no-store'})

    @router.post('/notifications/read')
    def read_notification(payload: NotificationId, request: Request):
        require_origin(request)
        with db() as connection:
            user = current_user(request, connection)
            result = connection.execute('UPDATE wl_notifications SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?', (int(time.time()*1000), str(payload.id), user['id']))
            if not result.rowcount:
                raise HTTPException(404, '提醒不存在 / Notification not found')
        return {'ok': True}

    @router.post('/report')
    def submit_report(payload: SupportRequest, request: Request):
        require_origin(request)
        with db() as connection:
            user = current_user(request, connection)
            connection.execute('INSERT INTO wl_reports(id,user_id,kind,content,created_at) VALUES(?,?,?,?,?)', (str(uuid.uuid4()), user['id'], payload.kind, payload.content, int(time.time()*1000)))
        return {'ok': True}

    @router.get('/state')
    def state(request: Request):
        with db() as c:
            user = current_user(request, c)
            uid = user['id']
            def rows(sql, params):
                return [dict(row) for row in c.execute(sql, params).fetchall()]
            profile = c.execute('SELECT name,city,industry,experience,topics,contact,available FROM wl_profiles WHERE user_id=?', (uid,)).fetchone()
            onboard = c.execute('SELECT name,city,identity,stage,industry,topics FROM wl_onboarding WHERE user_id=?', (uid,)).fetchone()
            onboarding = dict(onboard) if onboard else None
            if onboarding is not None:
                onboarding['topics'] = json.loads(onboarding['topics'])
            feed = rows("""SELECT r.id,q.title,q.summary,q.goal,r.reason,r.created_at,CASE WHEN a.id IS NULL THEN 0 ELSE 1 END AS answered FROM wl_recommendations r JOIN wl_questions q ON q.id=r.question_id JOIN wl_question_permissions qp ON qp.question_id=q.id AND qp.feed_allowed=1 LEFT JOIN wl_answers a ON a.recommendation_id=r.id WHERE r.recipient_id=? AND q.status='published' ORDER BY r.created_at DESC LIMIT 100""", (uid,))
            questions = rows("""SELECT q.id,q.title,q.summary,q.goal,q.status,q.created_at,(SELECT COUNT(*) FROM wl_question_views v WHERE v.question_id=q.id) AS views,(SELECT COUNT(*) FROM wl_answers a JOIN wl_recommendations r ON r.id=a.recommendation_id WHERE r.question_id=q.id) AS answer_count FROM wl_questions q WHERE q.user_id=? ORDER BY q.created_at DESC""", (uid,))
            matches = rows("""SELECT m.id,m.status,m.reason,m.owner_id,m.candidate_id,q.title,q.summary,q.goal,p.name,p.city,p.industry,(SELECT outcome FROM wl_connection_outcomes WHERE match_id=m.id AND user_id=?) AS my_outcome FROM wl_matches m JOIN wl_questions q ON q.id=m.question_id JOIN wl_profiles p ON p.user_id=CASE WHEN m.owner_id=? THEN m.candidate_id ELSE m.owner_id END WHERE m.owner_id=? OR (m.candidate_id=? AND m.status IN ('pending','accepted','rejected')) ORDER BY m.created_at DESC""", (uid,uid,uid,uid))
            answers = rows("""SELECT a.id,q.id AS question_id,q.title,a.body,a.created_at,COALESCE(p.name,'成员') AS author,f.verdict FROM wl_answers a JOIN wl_recommendations r ON r.id=a.recommendation_id JOIN wl_questions q ON q.id=r.question_id LEFT JOIN wl_profiles p ON p.user_id=a.author_id LEFT JOIN wl_answer_feedback f ON f.answer_id=a.id WHERE q.user_id=? ORDER BY a.created_at DESC LIMIT 100""", (uid,))
            notification_rows = rows('SELECT id,kind,reference_id,created_at,read_at FROM wl_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100', (uid,))
            points = c.execute('SELECT COALESCE(SUM(amount),0) AS total FROM wl_points WHERE user_id=?', (uid,)).fetchone()['total']
            admins = {x.strip().lower() for x in os.getenv('WENLU_ADMIN_EMAILS', '').split(',') if x.strip()}
            return JSONResponse({'user':user, 'admin':user['email'].lower() in admins, 'profile':dict(profile) if profile else None, 'onboarding':onboarding, 'feed':feed, 'answers':answers, 'questions':questions, 'matches':matches, 'notifications':notification_rows, 'points':points, 'models':{'configured':False,'models':[],'selected':None}, 'paymentAvailable':False, 'aiSimulation':os.getenv('WENLU_PREVIEW_BEARER')=='1' and os.getenv('WENLU_AI_SIMULATION')=='1'}, headers={'Cache-Control':'no-store'})

    @router.post('/invite')
    def invite(request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request, c)
            c.execute('BEGIN IMMEDIATE')
            if not c.execute('SELECT 1 FROM wl_onboarding WHERE user_id=?', (user['id'],)).fetchone():
                raise HTTPException(400, '请先完善个人资料 / Complete your profile first')
            now = int(time.time()*1000)
            count = c.execute('SELECT count(*) FROM wl_personal_invite_issuance WHERE owner_id=? AND created_at>?', (user['id'], now-86400000)).fetchone()[0]
            if count >= 5:
                raise HTTPException(429, '今天已达到邀请码生成上限 / Daily invitation limit reached')
            code = secrets.token_urlsafe(24)
            digest = hashlib.sha256(code.encode()).hexdigest()
            expires = now + 7*86400000
            c.execute('INSERT INTO wl_invites VALUES(?,?,?,?)', (digest,5,expires,now))
            c.execute('INSERT INTO wl_invite_owners VALUES(?,?,?)', (digest,user['id'],now))
            c.execute('INSERT INTO wl_personal_invite_issuance VALUES(?,?,?)', (digest,user['id'],now))
            return JSONResponse({'code':code, 'uses':5, 'expiresAt':expires}, headers={'Cache-Control':'no-store'})

    @router.post('/view')
    def view(payload: NotificationId, request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request,c)
            row = c.execute("SELECT q.id FROM wl_recommendations r JOIN wl_questions q ON q.id=r.question_id JOIN wl_question_permissions p ON p.question_id=q.id AND p.feed_allowed=1 WHERE r.id=? AND r.recipient_id=? AND q.status='published'",(str(payload.id),user['id'])).fetchone()
            if not row:
                raise HTTPException(404,'问题不存在 / Question unavailable')
            c.execute('INSERT OR IGNORE INTO wl_question_views VALUES(?,?,?)',(row['id'],user['id'],int(time.time()*1000)))
            return {'ok':True}

    @router.post('/feedback')
    def feedback(payload: Feedback, request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request,c)
            row = c.execute('SELECT q.user_id FROM wl_answers a JOIN wl_recommendations r ON r.id=a.recommendation_id JOIN wl_questions q ON q.id=r.question_id WHERE a.id=?',(str(payload.id),)).fetchone()
            if not row or row['user_id'] != user['id']:
                raise HTTPException(404,'回答不存在 / Response unavailable')
            c.execute('INSERT INTO wl_answer_feedback VALUES(?,?,?,?) ON CONFLICT(answer_id) DO UPDATE SET verdict=excluded.verdict,updated_at=excluded.updated_at',(str(payload.id),user['id'],payload.verdict,int(time.time()*1000)))
            return {'ok':True}

    @router.post('/connection/outcome')
    def outcome(payload: Outcome, request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request,c)
            row = c.execute("SELECT owner_id,candidate_id FROM wl_matches WHERE id=? AND status='accepted'",(str(payload.id),)).fetchone()
            if not row or user['id'] not in (row['owner_id'],row['candidate_id']):
                raise HTTPException(404,'连接不可用 / Connection unavailable')
            c.execute('INSERT INTO wl_connection_outcomes VALUES(?,?,?,?) ON CONFLICT(match_id,user_id) DO UPDATE SET outcome=excluded.outcome,updated_at=excluded.updated_at',(str(payload.id),user['id'],payload.outcome,int(time.time()*1000)))
            return {'ok':True}

    @router.post('/answers/connect')
    def connect_answer(payload: ConsentId, request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request,c)
            c.execute('BEGIN IMMEDIATE')
            row = c.execute("SELECT q.id AS question_id,q.user_id,a.author_id FROM wl_answers a JOIN wl_recommendations r ON r.id=a.recommendation_id JOIN wl_questions q ON q.id=r.question_id WHERE a.id=? AND q.status='published'",(str(payload.id),)).fetchone()
            if not row or row['user_id'] != user['id']:
                raise HTTPException(404,'回答不存在 / Response unavailable')
            previous = c.execute('SELECT id,status FROM wl_matches WHERE question_id=? AND candidate_id=?',(row['question_id'],row['author_id'])).fetchone()
            if previous:
                match_id = previous['id']
                if previous['status']=='proposed':
                    c.execute("UPDATE wl_matches SET status='pending' WHERE id=?",(match_id,))
                    c.execute('INSERT INTO wl_notifications(id,user_id,kind,reference_id,created_at) VALUES(?,?,?,?,?)',(str(uuid.uuid4()),row['author_id'],'connection_request',match_id,int(time.time()*1000)))
                elif previous['status'] not in ('pending','accepted'):
                    raise HTTPException(409,'该连接已关闭 / Connection is closed')
            else:
                match_id = str(uuid.uuid4())
                c.execute("INSERT INTO wl_matches VALUES(?,?,?,?,?,'pending',?)",(match_id,row['question_id'],user['id'],row['author_id'],'提问者希望就你的回答继续交流 / The asker would like to continue the conversation',int(time.time()*1000)))
                c.execute('INSERT INTO wl_notifications(id,user_id,kind,reference_id,created_at) VALUES(?,?,?,?,?)',(str(uuid.uuid4()),row['author_id'],'connection_request',match_id,int(time.time()*1000)))
            return {'id':match_id}

    @router.post('/matches/{match_id}/{action}')
    def decide_match(match_id: uuid.UUID, action: Literal['request','accept','reject','withdraw'], request: Request):
        require_origin(request)
        with db() as c:
            user = current_user(request,c)
            c.execute('BEGIN IMMEDIATE')
            mid = str(match_id)
            match = c.execute('SELECT id,owner_id,candidate_id,status FROM wl_matches WHERE id=?',(mid,)).fetchone()
            if not match:
                raise HTTPException(404,'连接不存在 / Not found')
            if action == 'request' and match['owner_id']==user['id'] and match['status']=='proposed':
                status='pending'
            elif action == 'accept' and match['candidate_id']==user['id'] and match['status']=='pending':
                profile = c.execute('SELECT available FROM wl_profiles WHERE user_id=?',(user['id'],)).fetchone()
                if not profile or not profile['available']:
                    raise HTTPException(400,'请先启用交流 / Enable introductions')
                status='accepted'
                c.execute('INSERT INTO wl_notifications(id,user_id,kind,reference_id,created_at) VALUES(?,?,?,?,?)',(str(uuid.uuid4()),match['owner_id'],'connection_accepted',mid,int(time.time()*1000)))
            elif action == 'reject' and match['candidate_id']==user['id'] and match['status']=='pending':
                status='rejected'
            elif action == 'withdraw' and match['owner_id']==user['id'] and match['status'] in ('proposed','pending'):
                status='withdrawn'
            else:
                raise HTTPException(403,'操作不可用 / Action unavailable')
            c.execute('UPDATE wl_matches SET status=? WHERE id=?',(status,mid))
            return {'ok':True}

    return router
