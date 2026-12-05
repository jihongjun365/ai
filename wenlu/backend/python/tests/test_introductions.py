import hashlib
import json
import sqlite3
import time
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_profile_consent_message_requests_and_private_chat(tmp_path,monkeypatch):
    path=tmp_path/'intro.sqlite'; now=int(time.time()*1000)
    owner='10000000-0000-4000-8000-000000000001';peer='10000000-0000-4000-8000-000000000002';other='10000000-0000-4000-8000-000000000003';q='20000000-0000-4000-8000-000000000001';r='30000000-0000-4000-8000-000000000001'
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
        CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
        CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);
        CREATE TABLE wl_profiles(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,industry TEXT,experience TEXT,topics TEXT,contact TEXT);
        CREATE TABLE wl_answers(id TEXT PRIMARY KEY,recommendation_id TEXT,author_id TEXT,body TEXT,created_at INTEGER);
        CREATE TABLE wl_attempts(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
        CREATE TABLE wl_questions(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,summary TEXT,goal TEXT,status TEXT);
        CREATE TABLE wl_question_permissions(question_id TEXT PRIMARY KEY,feed_allowed INTEGER);
        CREATE TABLE wl_onboarding(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,identity TEXT,stage TEXT,industry TEXT,topics TEXT);
        CREATE TABLE wl_recommendations(id TEXT PRIMARY KEY,question_id TEXT,recipient_id TEXT,reason TEXT,created_at INTEGER);
        CREATE TABLE wl_notifications(id TEXT PRIMARY KEY,user_id TEXT,kind TEXT,reference_id TEXT,created_at INTEGER);''')
        for uid,email,token in [(owner,'owner@example.test','a'*64),(peer,'peer@example.test','b'*64),(other,'other@example.test','c'*64)]:
            db.execute('INSERT INTO wl_users VALUES(?,?)',(uid,email));db.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
            db.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?)',(uid,email.split('@')[0],'北京','创始人','初创期','企业服务',json.dumps(['客户增长'])))
        db.execute('INSERT INTO wl_profiles VALUES(?,?,?,?,?,?,?)',(owner,'owner','北京','企业服务','个人经历','客户增长','private-contact'))
        db.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?)',(q,owner,'寻找客户','问题摘要','经验','published'))
        db.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(q,))
        db.execute('INSERT INTO wl_recommendations VALUES(?,?,?,?,?)',(r,q,peer,'相关',now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    headers=lambda c:{'origin':'http://testserver','x-wenlu-session':c*64}
    with TestClient(module.app) as client:
        url='/api/wenlu/intro/'
        assert client.get(url+'profile/'+r,headers=headers('c')).status_code==404
        profile=client.get(url+'profile/'+r,headers=headers('b')).json()
        assert profile['profile'] is None and profile['question']['title']=='寻找客户'
        assert client.post(url+'sharing',headers=headers('a'),json={'enabled':True}).status_code==200
        profile=client.get(url+'profile/'+r,headers=headers('b')).json()['profile']
        assert profile['name']=='owner' and 'email' not in profile and 'contact' not in profile
        assert client.post(url+'sharing',headers=headers('a'),json={'enabled':False}).status_code==200
        assert client.get(url+'profile/'+r,headers=headers('b')).json()['profile'] is None
        body={'recommendationId':r,'message':'愿意分享我的经验','consent':True}
        assert client.post(url+'request',headers=headers('c'),json=body).status_code==404
        assert client.post(url+'request',headers=headers('b'),json={**body,'consent':False}).status_code==400
        sent=client.post(url+'request',headers=headers('b'),json=body);assert sent.status_code==200
        intro=sent.json()['id']
        assert client.post(url+'request',headers=headers('b'),json=body).status_code==409
        assert client.get('/api/wenlu/chat/'+intro+'/messages',headers=headers('a')).status_code==404
        assert client.post(url+'decision',headers=headers('b'),json={'id':intro,'action':'accept','consent':True}).status_code==403
        assert client.post(url+'decision',headers=headers('c'),json={'id':intro,'action':'accept','consent':True}).status_code==404
        assert client.get(url+'requests',headers=headers('c')).json()==[]
        with sqlite3.connect(path) as db:
            db.execute('UPDATE wl_questions SET status=? WHERE id=?',('paused',q))
        assert client.post(url+'decision',headers=headers('a'),json={'id':intro,'action':'accept','consent':True}).status_code==404
        with sqlite3.connect(path) as db:
            db.execute('UPDATE wl_questions SET status=? WHERE id=?',('published',q))
        assert client.post(url+'decision',headers=headers('a'),json={'id':intro,'action':'accept','consent':True}).status_code==200
        assert client.get('/api/wenlu/chat/'+intro+'/messages',headers=headers('c')).status_code==404
        profile_url=url+'connections/'+intro+'/profile'
        assert client.get(profile_url,headers=headers('c')).status_code==404
        assert client.get(profile_url,headers=headers('b')).json()['profile'] is None
        assert client.post(profile_url,headers=headers('a'),json={'enabled':True}).status_code==200
        assert client.get(profile_url,headers=headers('b')).json()['profile']['contact']=='private-contact'
        assert client.get(profile_url,headers=headers('b')).json()['profile']['email']=='owner@example.test'
        assert client.post(profile_url,headers=headers('a'),json={'enabled':False}).status_code==200
        assert client.get(profile_url,headers=headers('b')).json()['profile'] is None
        with sqlite3.connect(path) as db:
            db.execute('INSERT INTO wl_answers VALUES(?,?,?,?,?)',('answer',r,peer,'私有回答',now))
        assert client.get(url+'my-answers',headers=headers('b')).json()[0]['body']=='私有回答'
        assert client.get(url+'my-answers',headers=headers('c')).json()==[]
        history=client.get('/api/wenlu/chat/'+intro+'/messages',headers=headers('a')).json()
        assert len(history)==1 and history[0]['body']=='愿意分享我的经验'
        with client.websocket_connect('/api/wenlu/chat/'+intro+'/socket',headers={'origin':'http://testserver'}) as ws:
            ws.send_json({'type':'auth','token':'b'*64});assert ws.receive_json()['type']=='ready'
            ws.send_json({'type':'message','client_id':'12345678','body':'你好'});assert ws.receive_json()['body']=='你好'
        assert len(client.get('/api/wenlu/chat/'+intro+'/messages',headers=headers('a')).json())==2
        assert client.post(url+'decision',headers=headers('a'),json={'id':intro,'action':'close','consent':True}).status_code==200
        assert client.get('/api/wenlu/chat/'+intro+'/messages',headers=headers('a')).status_code==404
