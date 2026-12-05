"""Deterministic end-to-end recommendation simulation, isolated test data only."""
import hashlib
import json
import sqlite3
import time
import uuid
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module
from wenlu.backend.python.init_db import initialize_sqlite


def test_recommendation_example_rank_and_send(tmp_path, monkeypatch):
    path=tmp_path/'scenario.sqlite';initialize_sqlite(str(path));now=int(time.time()*1000)
    ids=[str(uuid.uuid4()) for _ in range(6)];owner,admin,first,second,no_consent,no_overlap=ids
    tokens=[x*64 for x in 'abcdef'];qid=str(uuid.uuid4())
    with sqlite3.connect(path) as c:
        for uid,token in zip(ids,tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@example.test','pw',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'如何找到第一批客户','正在拓展企业客户','寻找相关经验','published',now,now))
        c.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
        for uid,name,topics in [(first,'候选甲',['客户增长','产品与创新']),(second,'候选乙',['客户增长']),(no_consent,'候选丙',['客户增长','产品与创新']),(no_overlap,'候选丁',['供应链'])]:
            c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(uid,name,'北京','创始人','初创期','企业服务',json.dumps(topics,ensure_ascii=False),now))
            c.execute('INSERT INTO wl_profiles VALUES(?,?,?,?,?,?,?,?,?)',(uid,name,'北京','企业服务','经验','标签','',1,now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_ADMIN_EMAILS',admin+'@example.test')
    monkeypatch.setattr(module,'configured_model',lambda _:{'base':'https://mock.invalid/v1','key':'mock','model':'mock'})
    class Response:
        def raise_for_status(self): pass
        def json(self): return {'choices':[{'message':{'content':'{"topics":["客户增长","产品与创新"],"note":"仅供确认"}'}}]}
    class Client:
        def __init__(self,**_):pass
        async def __aenter__(self):return self
        async def __aexit__(self,*_):pass
        async def post(self,*_,**__):return Response()
    monkeypatch.setattr(module.httpx,'AsyncClient',Client)
    h=lambda i:{'origin':'http://testserver','x-wenlu-session':tokens[i]}
    with TestClient(module.app) as c:
        analysis=c.post('/api/wenlu/recommendation/analyze',headers=h(0),json={'id':qid,'consent':True})
        assert analysis.status_code==200
        topics=analysis.json()['topics']
        assert c.post('/api/wenlu/recommendation/confirm',headers=h(0),json={'id':qid,'consent':True,'topics':topics}).status_code==200
        for i in (2,3,5): assert c.post('/api/wenlu/recommendation/preference',headers=h(i),json={'enabled':True}).status_code==200
        result=c.get('/api/wenlu/recommendation/suggestions?id='+qid,headers=h(1)).json()
        assert [(x['name'],x['score']) for x in result['suggestions']]==[('候选甲',2),('候选乙',1)]
        assert c.post('/api/wenlu/recommendation/send',headers=h(1),json={'questionId':qid,'recipientId':first}).status_code==200
        assert c.post('/api/wenlu/recommendation/send',headers=h(1),json={'questionId':qid,'recipientId':first}).status_code==409
        after=c.get('/api/wenlu/recommendation/suggestions?id='+qid,headers=h(1)).json()
        assert [x['name'] for x in after['suggestions']]==['候选乙']
        assert c.get('/api/wenlu/notifications',headers=h(2)).json()[0]['kind']=='recommendation'
        print('模拟结果：甲匹配2个标签、乙1个；丙未授权和丁无重合被排除；发送甲后不再重复推荐。')


def test_disabled_user_cannot_be_suggested_or_sent(tmp_path, monkeypatch):
    path=tmp_path/'disabled.sqlite'; initialize_sqlite(str(path)); now=int(time.time()*1000)
    owner,admin,candidate=[str(uuid.uuid4()) for _ in range(3)];qid=str(uuid.uuid4());token='b'*64
    with sqlite3.connect(path) as c:
        for uid in (owner,admin,candidate):c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@example.test','pw',now))
        c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),admin,now+60000))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'title','summary','goal','published',now,now))
        c.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
        c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(candidate,'Candidate','北京','创始人','初创','服务',json.dumps(['客户增长']),now))
        c.execute('INSERT INTO wl_profiles VALUES(?,?,?,?,?,?,?,?,?)',(candidate,'Candidate','北京','服务','经验','标签','',1,now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True);monkeypatch.setenv('WENLU_ADMIN_EMAILS',admin+'@example.test')
    h={'origin':'http://testserver','x-wenlu-session':token}
    with TestClient(module.app) as c:
        with sqlite3.connect(path) as db:
            db.execute('INSERT INTO wl_question_topics VALUES(?,?,?,?)',(qid,owner,json.dumps(['客户增长']),now))
            db.execute('INSERT INTO wl_reco_preferences VALUES(?,?,?)',(candidate,1,now))
            db.execute('INSERT INTO wl_user_controls VALUES(?,?,?)',(candidate,1,now))
        assert c.get('/api/wenlu/recommendation/suggestions?id='+qid,headers=h).json()['suggestions']==[]
        assert c.post('/api/wenlu/recommendation/send',headers=h,json={'questionId':qid,'recipientId':candidate}).status_code==400
        with sqlite3.connect(path) as db:
            db.execute('UPDATE wl_user_controls SET disabled=0 WHERE user_id=?',(candidate,))
            db.execute('INSERT INTO wl_user_controls VALUES(?,?,?)',(owner,1,now))
        assert c.get('/api/wenlu/recommendation/suggestions?id='+qid,headers=h).status_code==404
        assert c.post('/api/wenlu/recommendation/send',headers=h,json={'questionId':qid,'recipientId':candidate}).status_code==400
