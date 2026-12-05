import hashlib
import sqlite3
import time
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_node_compatible_password():
    assert module.password_hash('test-password','0123456789abcdef0123456789abcdef') == 'e11d84370437e946801cf04dc2e60f9d56c696beffe896092cee0e389d23d783195c0103895cb13101e58702b2d8eb62e38a7baa5bcfd17e4469a9dddd710ca8'


def test_register_login_logout(tmp_path, monkeypatch):
    path = tmp_path / 'auth.sqlite'
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT UNIQUE COLLATE NOCASE,password_hash TEXT,created_at INTEGER);
          CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
          CREATE TABLE wl_invites(code_hash TEXT PRIMARY KEY,remaining INTEGER,expires_at INTEGER,created_at INTEGER);
          CREATE TABLE wl_attempts(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
          CREATE TABLE wl_invite_owners(code_hash TEXT PRIMARY KEY,owner_id TEXT,created_at INTEGER);
          CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);''')
        db.execute('INSERT INTO wl_invites VALUES(?,?,?,?)', (hashlib.sha256(b'valid-code').hexdigest(), 1, int(time.time()*1000)+60000, int(time.time()*1000)))
    monkeypatch.setattr(module, 'DB_PATH', str(path)); monkeypatch.setattr(module, 'PREVIEW', True)
    monkeypatch.setenv('WENLU_COOKIE_SECURE','0')
    origin={'origin':'http://testserver','x-wenlu-preview':'1'}
    with TestClient(module.app) as c:
        payload={'email':'User@example.com','password':'test-password','invite':'valid-code','remember':True}
        assert c.post('/api/wenlu/register', json=payload).status_code == 403
        assert c.post('/api/wenlu/register', headers=origin, json={**payload,'invite':'bad'}).status_code == 400
        result = c.post('/api/wenlu/register', headers=origin, json=payload)
        assert result.status_code == 200 and result.json()['user']['email']=='user@example.com'
        token = result.json()['previewToken']
        assert len(token)==64 and 'test-password' not in result.text
        assert c.post('/api/wenlu/register', headers=origin, json={**payload,'email':'second@example.com'}).status_code == 400
        opened=c.post('/api/wenlu/register',headers=origin,json={'email':'open@example.com','password':'test-password'})
        assert opened.status_code==200
        monkeypatch.setenv('WENLU_OPEN_REGISTRATION','0')
        assert c.post('/api/wenlu/register',headers=origin,json={'email':'closed@example.com','password':'test-password'}).status_code==400
        assert c.post('/api/wenlu/login', headers=origin, json={'email':'user@example.com','password':'wrong-password'}).status_code == 401
        result = c.post('/api/wenlu/login', headers=origin, json={'email':'user@example.com','password':'test-password'})
        assert result.status_code == 200
        token = result.json()['previewToken']
        assert c.post('/api/wenlu/logout', headers={**origin, 'x-wenlu-session':token}, json={}).status_code == 200
        with module.db() as db:
            assert module.authenticate(db,token) is None
        assert c.post('/api/wenlu/login',headers={'origin':'http://evil.example'},json={'email':'user@example.com','password':'test-password'}).status_code == 403
