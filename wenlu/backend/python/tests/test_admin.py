import base64
import hashlib
import sqlite3
import time
import uuid

from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_admin_security_model_storage_and_controls(tmp_path,monkeypatch):
    path=tmp_path/'admin.sqlite'; admin,user=str(uuid.uuid4()),str(uuid.uuid4()); atok='a'*64;utok='b'*64; now=int(time.time()*1000)
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT,password_hash TEXT,created_at INTEGER);
          CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
          CREATE TABLE wl_matches(id TEXT PRIMARY KEY,question_id TEXT,owner_id TEXT,candidate_id TEXT,status TEXT);
          CREATE TABLE wl_questions(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,summary TEXT,goal TEXT,status TEXT,created_at INTEGER,updated_at INTEGER);
          CREATE TABLE wl_question_permissions(question_id TEXT PRIMARY KEY,feed_allowed INTEGER);
          CREATE TABLE wl_recommendations(id TEXT PRIMARY KEY,question_id TEXT,recipient_id TEXT,reason TEXT,created_at INTEGER);
          CREATE TABLE wl_answers(id TEXT PRIMARY KEY,recommendation_id TEXT,author_id TEXT,body TEXT,created_at INTEGER);
          CREATE TABLE wl_onboarding(user_id TEXT PRIMARY KEY,name TEXT,city TEXT,industry TEXT);
          CREATE TABLE wl_attempts(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
          CREATE TABLE wl_settings(key TEXT PRIMARY KEY,value TEXT);
          CREATE TABLE wl_audit(id INTEGER PRIMARY KEY,actor_id TEXT,action TEXT,target TEXT,created_at INTEGER);''')
        for uid,email,token in [(admin,'admin@example.test',atok),(user,'user@example.test',utok)]:
            salt='a'*32;password=salt+':'+module.password_hash('password123',salt)
            db.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,email,password,now))
            db.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
        question=str(uuid.uuid4())
        db.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(question,user,'公开问题','公开背景','交流','published',now,now))
        db.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(question,))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_ADMIN_EMAILS','admin@example.test')
    monkeypatch.delenv('WENLU_CONFIG_KEY',raising=False)
    headers=lambda t:{'origin':'http://testserver','x-wenlu-session':t}
    model={'provider':'deepseek','model':'example-model','apiKey':'secret-test-key'}
    with TestClient(module.app) as client:
        assert client.get('/api/wenlu/intro/admin').status_code==200
        for endpoint in ('model','users','questions','growth'):
            assert client.get('/api/wenlu/intro/admin/'+endpoint).status_code==401
            assert client.get('/api/wenlu/intro/admin/'+endpoint,headers=headers(utok)).status_code==403
            assert client.get('/api/wenlu/intro/admin/'+endpoint,headers=headers(atok)).status_code==200
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(utok),json=model).status_code==403
        assert client.post('/api/wenlu/intro/admin/model',headers={'x-wenlu-session':atok},json=model).status_code==403
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json=model).status_code==503
        monkeypatch.setenv('WENLU_CONFIG_KEY',base64.b64encode(b'k'*32).decode())
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json={**model,'provider':'evil'}).status_code==400
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json={**model,'apiKey':''}).status_code==400
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json=model).status_code==200
        info=client.get('/api/wenlu/intro/admin/model',headers=headers(atok))
        assert info.json()['model']=='example-model' and 'secret-test-key' not in info.text
        with sqlite3.connect(path) as db:
            stored=db.execute('SELECT secret FROM wl_ai_config').fetchone()[0]
            assert 'secret-test-key' not in stored
        with module.db() as db:
            config=module.configured_model(db)
            assert config=={'base':'https://api.deepseek.com','key':'secret-test-key','model':'example-model'}
        class Response:
            def raise_for_status(self): pass
            def json(self): return {'choices':[{'message':{'content':'test response'}}]}
        class Mock:
            def __init__(self,**kwargs): pass
            async def __aenter__(self):return self
            async def __aexit__(self,*args):pass
            async def post(self,url,**kwargs):
                assert url=='https://api.deepseek.com/chat/completions'
                assert kwargs['json']['model']=='example-model'
                assert kwargs['headers']['Authorization']=='Bearer secret-test-key'
                return Response()
        monkeypatch.setattr(module.httpx,'AsyncClient',Mock)
        payload={'messages':[{'role':'user','content':'测试'}],'consent':True,'language':'zh'}
        assert client.post('/api/wenlu/ai',headers=headers(utok),json=payload).json()=={'text':'test response'}
        assert client.post('/api/wenlu/ai',headers=headers(utok),json={**payload,'model':'example-model'}).status_code==400
        user_questions=f'/api/wenlu/intro/admin/users/{user}/questions'
        assert client.get(user_questions).status_code==401
        assert client.get(user_questions,headers=headers(utok)).status_code==403
        listed=client.get(user_questions,headers=headers(atok)).json()
        assert listed['user']['email']=='user@example.test' and listed['questions'][0]['id']==question
        assert client.get(f'/api/wenlu/intro/admin/users/{uuid.uuid4()}/questions',headers=headers(atok)).status_code==404
        with sqlite3.connect(path) as connection:
            draft=str(uuid.uuid4());connection.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(draft,user,'秘密草稿','内容','目标','draft',now,now))
        assert '秘密草稿' not in client.get(user_questions,headers=headers(atok)).text
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json={'provider':'deepseek','model':'next-model','apiKey':''}).status_code==200
        with module.db() as db:
            config=module.configured_model(db)
            assert config['key']=='secret-test-key' and config['model']=='next-model'
        assert client.post('/api/wenlu/intro/admin/model',headers=headers(atok),json={'provider':'qwen','model':'qwen-plus','apiKey':''}).status_code==400
        assert client.get('/api/wenlu/intro/admin/model',headers=headers(atok)).json()['model']=='next-model'
        assert client.post('/api/wenlu/intro/admin/questions/pause',headers=headers(utok),json={'id':question}).status_code==403
        assert client.post('/api/wenlu/intro/admin/questions/pause',headers=headers(atok),json={'id':question}).status_code==200
        with sqlite3.connect(path) as db:
            assert db.execute('SELECT feed_allowed FROM wl_question_permissions WHERE question_id=?',(question,)).fetchone()[0]==0
        assert client.post('/api/wenlu/intro/admin/users/control',headers=headers(atok),json={'userId':admin,'disabled':True}).status_code==403
        assert client.post('/api/wenlu/intro/admin/users/control',headers=headers(atok),json={'userId':user,'disabled':True}).status_code==200
        assert client.get('/api/wenlu/intro/my-answers',headers=headers(utok)).status_code==401
        assert client.post('/api/wenlu/login',headers={'origin':'http://testserver'},json={'email':'user@example.test','password':'password123'}).status_code==403
        assert client.post('/api/wenlu/intro/admin/users/control',headers=headers(atok),json={'userId':user,'disabled':False}).status_code==200
        assert client.post('/api/wenlu/login',headers={'origin':'http://testserver'},json={'email':'user@example.test','password':'password123'}).status_code==200
