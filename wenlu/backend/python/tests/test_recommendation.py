import hashlib
import json
import sqlite3
import time
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_recommendation_consent_analysis_and_revalidation(tmp_path,monkeypatch):
    path=tmp_path/'recommend.sqlite'; now=int(time.time()*1000)
    ids=['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000004']
    owner,member,admin,other=ids; qid='20000000-0000-4000-8000-000000000001'
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
        CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
        CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);
        CREATE TABLE wl_attempts(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
        CREATE TABLE wl_settings(key TEXT PRIMARY KEY,value TEXT);
        CREATE TABLE wl_questions(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,summary TEXT,goal TEXT,status TEXT);
        CREATE TABLE wl_question_permissions(question_id TEXT PRIMARY KEY,feed_allowed INTEGER);
        CREATE TABLE wl_profiles(user_id TEXT PRIMARY KEY,available INTEGER);
        CREATE TABLE wl_onboarding(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,industry TEXT,topics TEXT);
        CREATE TABLE wl_recommendations(id TEXT PRIMARY KEY,question_id TEXT,recipient_id TEXT,reason TEXT,created_at INTEGER);
        CREATE TABLE wl_notifications(id TEXT PRIMARY KEY,user_id TEXT,kind TEXT,reference_id TEXT,created_at INTEGER);
        CREATE TABLE wl_answers(id TEXT PRIMARY KEY,recommendation_id TEXT);
        CREATE TABLE wl_answer_checks(id TEXT PRIMARY KEY,user_id TEXT,recommendation_id TEXT,body_hash TEXT,feedback TEXT,expires_at INTEGER);
        CREATE TABLE wl_audit(actor_id TEXT,action TEXT,target TEXT,created_at INTEGER);''')
        for uid,email,token in [(owner,'owner@example.test','a'*64),(member,'member@example.test','b'*64),(admin,'admin@example.test','c'*64),(other,'other@example.test','d'*64)]:
            db.execute('INSERT INTO wl_users VALUES(?,?)',(uid,email));db.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
        db.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?)',(qid,owner,'寻找客户','需要拓展渠道','有相关经验的人','published'))
        db.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
        for uid,name in [(member,'测试成员'),(other,'未授权成员')]:
            db.execute('INSERT INTO wl_profiles VALUES(?,1)',(uid,));db.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?)',(uid,name,'北京','企业服务',json.dumps(['客户增长'],ensure_ascii=False)))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_ADMIN_EMAILS','admin@example.test');monkeypatch.setenv('AGENT_MODEL','test-model');monkeypatch.setenv('AGENT_BASE_URL','https://model.example/v1');monkeypatch.setenv('AGENT_API_KEY','fake-key')
    class Response:
        def raise_for_status(self): pass
        def json(self):return {'choices':[{'message':{'content':'{"topics":["客户增长"],"note":"确认目标客户"}'}}]}
    class MockClient:
        def __init__(self,**_kwargs):pass
        async def __aenter__(self):return self
        async def __aexit__(self,*_args):pass
        async def post(self,_url,**kwargs):
            assert '测试成员' not in json.dumps(kwargs['json'],ensure_ascii=False)
            return Response()
    monkeypatch.setattr(module.httpx,'AsyncClient',MockClient)
    headers=lambda ch:{'origin':'http://testserver','x-wenlu-session':ch*64}
    with TestClient(module.app) as client:
        endpoint='/api/wenlu/recommendation/'
        assert client.post(endpoint+'analyze',headers=headers('a'),json={'id':qid,'consent':False}).status_code==400
        assert client.post(endpoint+'analyze',headers=headers('b'),json={'id':qid,'consent':True}).status_code==404
        analysis=client.post(endpoint+'analyze',headers=headers('a'),json={'id':qid,'consent':True})
        assert analysis.status_code==200 and analysis.json()['topics']==['客户增长']
        assert client.post(endpoint+'confirm',headers=headers('a'),json={'id':qid,'consent':True,'topics':['未批准']} ).status_code==400
        assert client.post(endpoint+'confirm',headers=headers('a'),json={'id':qid,'consent':True,'topics':['客户增长']}).status_code==200
        assert client.get(endpoint+'suggestions?id='+qid,headers=headers('a')).status_code==403
        assert client.get(endpoint+'suggestions?id='+qid,headers=headers('c')).json()['suggestions']==[]
        assert client.post(endpoint+'preference',headers=headers('b'),json={'enabled':True}).status_code==200
        found=client.get(endpoint+'suggestions?id='+qid,headers=headers('c')).json()['suggestions']
        assert len(found)==1 and found[0]['user_id']==member
        assert client.post(endpoint+'preference',headers=headers('b'),json={'enabled':False}).status_code==200
        assert client.post(endpoint+'send',headers=headers('c'),json={'questionId':qid,'recipientId':member}).status_code==400
        assert client.post(endpoint+'preference',headers=headers('b'),json={'enabled':True}).status_code==200
        sent=client.post(endpoint+'send',headers=headers('c'),json={'questionId':qid,'recipientId':member})
        assert sent.status_code==200
        recid=sent.json()['id']
        assert client.post('/api/wenlu/answers/check',headers=headers('d'),json={'id':recid,'body':'我的经验','consent':True}).status_code==404
        checked=client.post('/api/wenlu/answers/check',headers=headers('b'),json={'id':recid,'body':'我的经验','consent':True})
        assert checked.status_code==200 and checked.json()['checkId']
        with sqlite3.connect(path) as db:
            assert db.execute('SELECT body_hash FROM wl_answer_checks WHERE id=?',(checked.json()['checkId'],)).fetchone()[0]==hashlib.sha256('我的经验'.encode()).hexdigest()
        assert client.post(endpoint+'send',headers=headers('c'),json={'questionId':qid,'recipientId':member}).status_code==409
        with sqlite3.connect(path) as db:
            assert db.execute('SELECT count(*) FROM wl_notifications').fetchone()[0]==1
            db.execute('UPDATE wl_questions SET status=? WHERE id=?',('paused',qid))
        assert client.get(endpoint+'suggestions?id='+qid,headers=headers('c')).status_code==404
