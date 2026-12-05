import hashlib
import sqlite3
import time
import uuid

from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_notifications_and_reports_are_authenticated_and_isolated(tmp_path, monkeypatch):
    path = tmp_path / 'members.sqlite'
    owner, other = str(uuid.uuid4()), str(uuid.uuid4())
    tokens = ['a' * 64, 'b' * 64]
    notification = str(uuid.uuid4())
    with sqlite3.connect(path) as connection:
        connection.executescript('''
            CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
            CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
            CREATE TABLE wl_matches(id TEXT PRIMARY KEY);
            CREATE TABLE wl_notifications(id TEXT PRIMARY KEY,user_id TEXT,kind TEXT,reference_id TEXT,created_at INTEGER,read_at INTEGER);
            CREATE TABLE wl_reports(id TEXT PRIMARY KEY,user_id TEXT,kind TEXT,content TEXT,status TEXT DEFAULT 'open',created_at INTEGER);
        ''')
        for user, token in zip((owner, other), tokens):
            connection.execute('INSERT INTO wl_users VALUES(?,?)', (user, user+'@example.test'))
            connection.execute('INSERT INTO wl_sessions VALUES(?,?,?)', (hashlib.sha256(token.encode()).hexdigest(), user, int(time.time()*1000)+60000))
        connection.execute('INSERT INTO wl_notifications VALUES(?,?,?,?,?,NULL)', (notification, owner, 'answer', 'ref', 1))
    monkeypatch.setattr(module, 'DB_PATH', str(path))
    monkeypatch.setattr(module, 'PREVIEW', True)
    owner_headers = {'origin':'http://testserver', 'x-wenlu-session':tokens[0]}
    other_headers = {'origin':'http://testserver', 'x-wenlu-session':tokens[1]}
    with TestClient(module.app) as client:
        assert client.get('/api/wenlu/notifications').status_code == 401
        assert len(client.get('/api/wenlu/notifications', headers=owner_headers).json()) == 1
        assert client.get('/api/wenlu/notifications', headers=other_headers).json() == []
        assert client.post('/api/wenlu/notifications/read', headers=other_headers, json={'id':notification}).status_code == 404
        assert client.post('/api/wenlu/notifications/read', headers={'x-wenlu-session':tokens[0]}, json={'id':notification}).status_code == 403
        assert client.post('/api/wenlu/notifications/read', headers=owner_headers, json={'id':notification}).status_code == 200
        first = client.get('/api/wenlu/notifications', headers=owner_headers).json()[0]['read_at']
        assert client.post('/api/wenlu/notifications/read', headers=owner_headers, json={'id':notification}).status_code == 200
        assert client.get('/api/wenlu/notifications', headers=owner_headers).json()[0]['read_at'] == first
        assert client.post('/api/wenlu/report', headers=owner_headers, json={'kind':'report','content':'  '}).status_code == 400
        assert client.post('/api/wenlu/report', headers=owner_headers, json={'kind':'deletion','content':' 删除申请 '}).status_code == 200
    with sqlite3.connect(path) as connection:
        assert connection.execute('SELECT user_id,kind,content,status FROM wl_reports').fetchone() == (owner, 'deletion', '删除申请', 'open')


def test_state_invites_views_feedback_and_outcomes(tmp_path, monkeypatch):
    from wenlu.backend.python.init_db import initialize_sqlite
    path = tmp_path / 'all.sqlite'
    initialize_sqlite(str(path))
    owner, peer, outsider = [str(uuid.uuid4()) for _ in range(3)]
    tokens = ['a'*64, 'b'*64, 'c'*64]
    qid, rid, answer, match = [str(uuid.uuid4()) for _ in range(4)]
    now = int(time.time()*1000)
    with sqlite3.connect(path) as c:
        for uid, token in zip((owner, peer, outsider), tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@example.test','pw',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
        for uid in (owner,peer):
            c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(uid,'Name','北京','创始人','初创期','企业服务','["客户增长"]',now))
            c.execute('INSERT INTO wl_profiles VALUES(?,?,?,?,?,?,?,?,?)',(uid,'Name','北京','企业服务','经验','客户增长','',1,now))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'标题','背景','目标','published',now,now))
        c.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
        c.execute('INSERT INTO wl_recommendations VALUES(?,?,?,?,?)',(rid,qid,peer,'原因',now))
        c.execute('INSERT INTO wl_answers VALUES(?,?,?,?,?)',(answer,rid,peer,'建议',now))
        c.execute('INSERT INTO wl_matches VALUES(?,?,?,?,?,?,?)',(match,qid,owner,peer,'原因','accepted',now))
    monkeypatch.setattr(module,'DB_PATH',str(path))
    monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_ADMIN_EMAILS',owner+'@example.test')
    def headers(i): return {'origin':'http://testserver','x-wenlu-session':tokens[i]}
    with TestClient(module.app) as c:
        state = c.get('/api/wenlu/state',headers=headers(0)).json()
        assert state['admin'] and state['onboarding']['topics']==['客户增长']
        assert state['questions'][0]['answer_count']==1 and state['answers'][0]['id']==answer
        assert state['matches'][0]['id']==match and state['paymentAvailable'] is False
        assert c.get('/api/wenlu/state',headers=headers(1)).json()['feed'][0]['answered']==1
        assert c.post('/api/wenlu/view',headers=headers(2),json={'id':rid}).status_code==404
        assert c.post('/api/wenlu/view',headers=headers(1),json={'id':rid}).status_code==200
        assert c.post('/api/wenlu/view',headers=headers(1),json={'id':rid}).status_code==200
        assert c.get('/api/wenlu/state',headers=headers(0)).json()['questions'][0]['views']==1
        assert c.post('/api/wenlu/feedback',headers=headers(1),json={'id':answer,'verdict':'helpful'}).status_code==404
        assert c.post('/api/wenlu/feedback',headers=headers(0),json={'id':answer,'verdict':'helpful'}).status_code==200
        assert c.get('/api/wenlu/state',headers=headers(0)).json()['answers'][0]['verdict']=='helpful'
        assert c.post('/api/wenlu/connection/outcome',headers=headers(2),json={'id':match,'outcome':'completed'}).status_code==404
        assert c.post('/api/wenlu/connection/outcome',headers=headers(0),json={'id':match,'outcome':'completed'}).status_code==200
        assert c.get('/api/wenlu/state',headers=headers(0)).json()['matches'][0]['my_outcome']=='completed'
        assert c.get('/api/wenlu/state',headers=headers(1)).json()['matches'][0]['my_outcome'] is None
        assert c.post('/api/wenlu/answers/connect',headers=headers(1),json={'id':answer,'consent':True}).status_code==404
        assert c.post('/api/wenlu/answers/connect',headers=headers(0),json={'id':answer,'consent':True}).json()['id']==match
        assert c.post(f'/api/wenlu/matches/{match}/withdraw',headers=headers(0),json={}).status_code==403
        with sqlite3.connect(path) as db:
            db.execute("UPDATE wl_matches SET status='proposed' WHERE id=?",(match,))
        assert c.post(f'/api/wenlu/matches/{match}/accept',headers=headers(2),json={}).status_code==403
        assert c.post(f'/api/wenlu/matches/{match}/request',headers=headers(0),json={}).status_code==200
        assert c.post(f'/api/wenlu/matches/{match}/accept',headers=headers(1),json={}).status_code==200
        assert c.post(f'/api/wenlu/matches/{match}/accept',headers=headers(1),json={}).status_code==403
        assert c.post('/api/wenlu/invite',headers=headers(2),json={}).status_code==400
        for _ in range(5):
            result=c.post('/api/wenlu/invite',headers=headers(0),json={})
            assert result.status_code==200 and result.json()['uses']==5
        assert c.post('/api/wenlu/invite',headers=headers(0),json={}).status_code==429
