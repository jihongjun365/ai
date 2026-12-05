"""Operations APIs; authorization is enforced on every request."""
import hashlib
import secrets
import time
import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, StringConstraints

Text500 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Text1000 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


class InviteWrite(BaseModel):
    uses: int = Field(ge=1, le=100, strict=True)
    days: int = Field(ge=1, le=90, strict=True)


class RecommendationWrite(BaseModel):
    questionId: uuid.UUID
    recipientId: uuid.UUID
    reason: Text500


class MatchWrite(BaseModel):
    questionId: uuid.UUID
    candidateId: uuid.UUID
    reason: Text1000


def create_operations_router(db, require_admin, require_origin):
    router = APIRouter(prefix='/api/wenlu/admin')

    @router.get('')
    def operations(request: Request):
        with db() as c:
            require_admin(request,c)
            def rows(query):
                return [dict(row) for row in c.execute(query).fetchall()]
            return JSONResponse({
                'models':{'configured':False,'models':[],'selected':None},
                'profiles':rows('SELECT user_id,name,city,industry,experience,topics,available FROM wl_profiles ORDER BY updated_at DESC LIMIT 200'),
                'recipients':rows('SELECT user_id,name,city,identity,stage,industry,topics FROM wl_onboarding ORDER BY updated_at DESC LIMIT 200'),
                'questions':rows("SELECT q.id,q.user_id,q.title,q.summary,q.goal,q.status,p.name FROM wl_questions q LEFT JOIN wl_profiles p ON p.user_id=q.user_id JOIN wl_question_permissions qp ON qp.question_id=q.id AND qp.feed_allowed=1 WHERE q.status='published' ORDER BY q.updated_at DESC LIMIT 200"),
                'reports':rows('SELECT id,user_id,kind,content,status,created_at FROM wl_reports ORDER BY created_at DESC LIMIT 200'),
                'audit':rows('SELECT action,target,created_at FROM wl_audit ORDER BY id DESC LIMIT 50'),
            },headers={'Cache-Control':'no-store'})

    @router.post('/invite')
    def create_invite(payload: InviteWrite, request: Request):
        require_origin(request)
        with db() as c:
            admin = require_admin(request,c)
            now = int(time.time()*1000)
            code = secrets.token_urlsafe(24)
            digest = hashlib.sha256(code.encode()).hexdigest()
            c.execute('INSERT INTO wl_invites VALUES(?,?,?,?)',(digest,payload.uses,now+payload.days*86400000,now))
            c.execute('INSERT INTO wl_audit(actor_id,action,target,created_at) VALUES(?,?,?,?)',(admin['id'],'create_invite',digest[:12],now))
            return JSONResponse({'code':code},headers={'Cache-Control':'no-store'})

    @router.post('/recommend')
    def recommend(payload: RecommendationWrite, request: Request):
        require_origin(request)
        with db() as c:
            admin = require_admin(request,c)
            c.execute('BEGIN IMMEDIATE')
            qid, recipient = str(payload.questionId), str(payload.recipientId)
            q = c.execute("SELECT q.user_id FROM wl_questions q JOIN wl_question_permissions p ON p.question_id=q.id AND p.feed_allowed=1 WHERE q.id=? AND q.status='published'",(qid,)).fetchone()
            if not q or q['user_id']==recipient:
                raise HTTPException(400,'问题不可推荐 / Question unavailable')
            if not c.execute('SELECT user_id FROM wl_onboarding WHERE user_id=?',(recipient,)).fetchone():
                raise HTTPException(400,'用户资料未完成 / Profile incomplete')
            if c.execute('SELECT 1 FROM wl_recommendations WHERE question_id=? AND recipient_id=?',(qid,recipient)).fetchone():
                raise HTTPException(409,'已经推荐 / Already recommended')
            now = int(time.time()*1000)
            rid = str(uuid.uuid4())
            c.execute('INSERT INTO wl_recommendations VALUES(?,?,?,?,?)',(rid,qid,recipient,payload.reason,now))
            c.execute('INSERT INTO wl_audit(actor_id,action,target,created_at) VALUES(?,?,?,?)',(admin['id'],'recommend_question',rid,now))
            c.execute('INSERT INTO wl_notifications(id,user_id,kind,reference_id,created_at) VALUES(?,?,?,?,?)',(str(uuid.uuid4()),recipient,'recommendation',rid,now))
            return {'id':rid}

    @router.post('/match')
    def create_match(payload: MatchWrite, request: Request):
        require_origin(request)
        with db() as c:
            admin = require_admin(request,c)
            c.execute('BEGIN IMMEDIATE')
            qid, candidate = str(payload.questionId), str(payload.candidateId)
            q = c.execute("SELECT id,user_id,status FROM wl_questions WHERE id=? AND status='published'",(qid,)).fetchone()
            if not q:
                raise HTTPException(400,'问题不可用 / Question unavailable')
            profile = c.execute('SELECT available FROM wl_profiles WHERE user_id=?',(candidate,)).fetchone()
            if not profile or not profile['available'] or q['user_id']==candidate:
                raise HTTPException(400,'候选人不可用 / Candidate unavailable')
            if c.execute('SELECT 1 FROM wl_matches WHERE question_id=? AND candidate_id=?',(qid,candidate)).fetchone():
                raise HTTPException(409,'候选已存在 / Candidate already exists')
            now=int(time.time()*1000); mid=str(uuid.uuid4())
            c.execute("INSERT INTO wl_matches VALUES(?,?,?,?,?,'proposed',?)",(mid,qid,q['user_id'],candidate,payload.reason,now))
            c.execute('INSERT INTO wl_audit(actor_id,action,target,created_at) VALUES(?,?,?,?)',(admin['id'],'propose_match',mid,now))
            return {'id':mid}

    return router
