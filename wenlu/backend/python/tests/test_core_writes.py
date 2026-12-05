import hashlib
import sqlite3
import time
import uuid

from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_migrated_core_writes_permissions_and_atomic_checks(tmp_path, monkeypatch):
    path = tmp_path / 'core.sqlite'
    users = [str(uuid.uuid4()) for _ in range(3)]
    owner, responder, other = users
    tokens = ['a'*64, 'b'*64, 'c'*64]
    with sqlite3.connect(path) as db:
        db.executescript('''
        CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
        CREATE TABLE wl_invites(code_hash TEXT PRIMARY KEY,remaining INTEGER,expires_at INTEGER,created_at INTEGER);
        CREATE TABLE wl_invite_owners(code_hash TEXT PRIMARY KEY,owner_id TEXT,created_at INTEGER);
        CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
        CREATE TABLE wl_matches(id TEXT PRIMARY KEY,question_id TEXT,owner_id TEXT,candidate_id TEXT,status TEXT);
        CREATE TABLE wl_profiles(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,industry TEXT,experience TEXT,topics TEXT,contact TEXT,available INTEGER,updated_at INTEGER);
        CREATE TABLE wl_onboarding(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,identity TEXT,stage TEXT,industry TEXT,topics TEXT,updated_at INTEGER);
        CREATE TABLE wl_questions(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,summary TEXT,goal TEXT,status TEXT DEFAULT 'draft',created_at INTEGER,updated_at INTEGER);
        CREATE TABLE wl_question_permissions(question_id TEXT PRIMARY KEY,feed_allowed INTEGER);
        CREATE TABLE wl_recommendations(id TEXT PRIMARY KEY,question_id TEXT,recipient_id TEXT,reason TEXT,created_at INTEGER);
        CREATE TABLE wl_answers(id TEXT PRIMARY KEY,recommendation_id TEXT UNIQUE,author_id TEXT,body TEXT,created_at INTEGER);
        CREATE TABLE wl_answer_checks(id TEXT PRIMARY KEY,user_id TEXT,recommendation_id TEXT,body_hash TEXT,feedback TEXT,expires_at INTEGER,used_at INTEGER);
        CREATE TABLE wl_notifications(id TEXT PRIMARY KEY,user_id TEXT,kind TEXT,reference_id TEXT,created_at INTEGER,read_at INTEGER);
        ''')
        for user,token in zip(users,tokens):
            db.execute('INSERT INTO wl_users VALUES(?,?)',(user,user+'@example.test'))
            db.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),user,int(time.time()*1000)+60000))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    header=lambda i:{'origin':'http://testserver','x-wenlu-session':tokens[i]}
    info={'name':'测试','city':'北京','identity':'创始人','stage':'初创期','industry':'企业服务','topics':['客户增长']}
    with TestClient(module.app) as client:
        assert client.post('/api/wenlu/onboarding',headers=header(0),json={**info,'topics':['不允许']}).status_code==400
        assert client.post('/api/wenlu/onboarding',headers={'x-wenlu-session':tokens[0]},json=info).status_code==403
        for i in (0,1): assert client.post('/api/wenlu/onboarding',headers=header(i),json=info).status_code==200
        assert client.post('/api/wenlu/profile',headers=header(0),json={'name':'测试','city':'北京','industry':'企业服务','experience':'经验','topics':'客户增长','contact':'','available':True}).status_code==200
        body={'title':'获客','summary':'背景','goal':'交流'}
        qid=client.post('/api/wenlu/questions',headers=header(0),json=body).json()['id']
        assert client.post('/api/wenlu/questions',headers=header(1),json={**body,'id':qid}).status_code==404
        assert client.post('/api/wenlu/publish',headers=header(1),json={'id':qid,'consent':True}).status_code==404
        assert client.post('/api/wenlu/publish',headers=header(0),json={'id':qid,'consent':False}).status_code==400
        assert client.post('/api/wenlu/publish',headers=header(0),json={'id':qid,'consent':True}).status_code==200
        assert client.post('/api/wenlu/questions',headers=header(0),json={**body,'id':qid}).status_code==404
        rid,check=str(uuid.uuid4()),str(uuid.uuid4()); answer='建议访谈客户'
        with sqlite3.connect(path) as db:
            db.execute('INSERT INTO wl_recommendations VALUES(?,?,?,?,?)',(rid,qid,responder,'相关',int(time.time()*1000)))
            db.execute('INSERT INTO wl_answer_checks VALUES(?,?,?,?,?,?,NULL)',(check,responder,rid,hashlib.sha256(answer.encode()).hexdigest(),'建议',int(time.time()*1000)+60000))
        data={'id':rid,'checkId':check,'body':answer,'confirmed':True}
        assert client.post('/api/wenlu/answers',headers=header(2),json=data).status_code==403
        assert client.post('/api/wenlu/answers',headers=header(1),json={**data,'body':'已修改'}).status_code==400
        assert client.post('/api/wenlu/answers',headers=header(1),json=data).status_code==200
        assert client.post('/api/wenlu/answers',headers=header(1),json=data).status_code==409
        with sqlite3.connect(path) as db:
            assert db.execute('select count(*) from wl_answers').fetchone()[0]==1
            assert db.execute("select count(*) from wl_notifications where user_id=? and kind='answer'",(owner,)).fetchone()[0]==1
        share = client.post('/api/wenlu/intro/question-share',headers=header(0),json={'id':qid,'consent':True})
        assert share.status_code==200
        # Targeted recipients cannot make a public link until the owner opts in.
        recipient='/api/wenlu/intro/recommendation-share'
        assert client.post(recipient,headers=header(1),json={'id':rid,'consent':True}).status_code==403
        assert client.post('/api/wenlu/intro/question-share',headers=header(1),json={'id':qid,'consent':True,'allowReshare':True}).status_code==404
        assert client.post('/api/wenlu/intro/question-share',headers=header(0),json={'id':qid,'consent':True,'allowReshare':True}).status_code==200
        forwarded=client.post(recipient,headers=header(1),json={'id':rid,'consent':True})
        assert forwarded.status_code==200
        forwarded_url='/api/wenlu/intro/question-share/'+forwarded.json()['token']
        assert client.get(forwarded_url).status_code==200
        assert client.post(recipient,headers=header(2),json={'id':rid,'consent':True}).status_code==403
        # Invitation exhaustion never prevents creating and scanning a question link.
        for _ in range(4):
            last=client.post('/api/wenlu/intro/question-share',headers=header(0),json={'id':qid,'consent':True,'allowReshare':True})
            assert last.status_code==200
        assert last.json()['invite'] and last.json()['uses']==5
        assert client.get('/api/wenlu/intro/question-share/'+last.json()['token']).status_code==200
        assert client.post('/api/wenlu/intro/question-share',headers=header(0),json={'id':qid,'consent':True,'allowReshare':False}).status_code==200
        assert client.get(forwarded_url).status_code==404
        assert client.post(recipient,headers=header(1),json={'id':rid,'consent':True}).status_code==403
        token=share.json()['token']; assert share.json()['invite']
        url='/api/wenlu/intro/question-share/'+token
        public=client.get(url)
        assert public.status_code==200 and public.json()=={'title':'获客','summary':'背景','goal':'交流'}
        assert client.get('/api/wenlu/intro/question-share/bad').status_code==404
        assert client.post(url+'/join',headers=header(0),json={'consent':True}).status_code==400
        assert client.post(url+'/join',headers=header(2),json={'consent':True}).status_code==403
        assert client.post('/api/wenlu/onboarding',headers=header(2),json=info).status_code==200
        joined=client.post(url+'/join',headers=header(2),json={'consent':True})
        assert joined.status_code==200
        assert client.post(url+'/join',headers=header(2),json={'consent':True}).json()['id']==joined.json()['id']
        assert client.post('/api/wenlu/intro/question/resolve',headers=header(1),json={'id':qid}).status_code==404
        assert client.post('/api/wenlu/intro/question/resolve',headers={'x-wenlu-session':tokens[0]},json={'id':qid}).status_code==403
        # Answering is distinct from resolution; it does not silently revoke the link.
        assert client.get(url).status_code==200
        assert client.post('/api/wenlu/intro/question/resolve',headers=header(0),json={'id':qid}).status_code==200
        assert client.post('/api/wenlu/intro/question/resolve',headers=header(0),json={'id':qid}).status_code==404
        assert client.get(url).status_code==404
        with sqlite3.connect(path) as db:
            assert db.execute('SELECT status FROM wl_questions WHERE id=?',(qid,)).fetchone()[0]=='resolved'
            assert db.execute('SELECT count(*) FROM wl_answers').fetchone()[0]==1
        qid=client.post('/api/wenlu/questions',headers=header(0),json=body).json()['id']
        assert client.post('/api/wenlu/publish',headers=header(0),json={'id':qid,'consent':True}).status_code==200
        assert client.post('/api/wenlu/pause',headers=header(1),json={'id':qid}).status_code==404
        assert client.post('/api/wenlu/pause',headers=header(0),json={'id':qid}).status_code==200
        assert client.get(url).status_code==404
        assert client.post(url+'/join',headers=header(2),json={'consent':True}).status_code==404
        with sqlite3.connect(path) as db:
            assert db.execute('select feed_allowed from wl_question_permissions where question_id=?',(qid,)).fetchone()[0]==0
