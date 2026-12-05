import base64
import hashlib
import sqlite3
import time
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module


def test_permissions_persistence_dedup_and_revocation(tmp_path, monkeypatch):
    path = tmp_path / 'chat.sqlite'
    connection = sqlite3.connect(path)
    connection.executescript('''
      CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
      CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
      CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);
      INSERT INTO wl_users VALUES('u1','one@example.test'),('u2','two@example.test'),('other','other@example.test');
      INSERT INTO wl_matches VALUES('match1','u1','u2','accepted'),('match2','u1','u2','pending');
    ''')
    tokens = {user: char * 64 for user, char in [('u1', 'a'), ('u2', 'b'), ('other', 'c')]}
    for user, token in tokens.items():
        connection.execute('INSERT INTO wl_sessions VALUES(?,?,?)', (hashlib.sha256(token.encode()).hexdigest(), user, int(time.time()*1000)+60000))
    connection.commit()
    connection.close()
    monkeypatch.setattr(module, 'DB_PATH', str(path))
    monkeypatch.setattr(module, 'PREVIEW', True)
    monkeypatch.setenv('WENLU_MESSAGE_KEY', base64.b64encode(b'k' * 32).decode())
    with TestClient(module.app) as client:
        assert client.get('/api/wenlu/chat/match1/messages').status_code == 401
        assert client.get('/api/wenlu/chat/match1/messages', headers={'x-wenlu-session': tokens['other']}).status_code == 404
        assert client.get('/api/wenlu/chat/match2/messages', headers={'x-wenlu-session': tokens['u1']}).status_code == 404
        for match, token in [('match1', tokens['other']), ('match2', tokens['u1'])]:
            with client.websocket_connect(f'/api/wenlu/chat/{match}/socket', headers={'origin':'http://testserver'}) as denied:
                denied.send_json({'type':'auth','token':token})
                assert denied.receive()['type'] == 'websocket.close'
        with client.websocket_connect('/api/wenlu/chat/match1/socket', headers={'origin': 'http://testserver'}) as a, client.websocket_connect('/api/wenlu/chat/match1/socket', headers={'origin': 'http://testserver'}) as b:
            a.send_json({'type':'auth','token':tokens['u1']}); assert a.receive_json()['type'] == 'ready'
            b.send_json({'type':'auth','token':tokens['u2']}); assert b.receive_json()['type'] == 'ready'
            payload = {'type':'message', 'body':'hello', 'client_id':'12345678'}
            a.send_json(payload); sent = a.receive_json(); assert sent['body'] == 'hello'; assert b.receive_json()['id'] == sent['id']
            a.send_json(payload); assert a.receive_json()['id'] == sent['id']; assert b.receive_json()['id'] == sent['id']
            history = client.get('/api/wenlu/chat/match1/messages', headers={'x-wenlu-session':tokens['u2']}).json()
            assert len(history) == 1 and history[0]['body'] == 'hello'
            with sqlite3.connect(path) as raw_db:
                stored, flag = raw_db.execute('SELECT body, body_encrypted FROM wl_chat_messages').fetchone()
                assert flag == 1 and 'hello' not in stored
            monkeypatch.setenv('WENLU_MESSAGE_KEY', base64.b64encode(b'x' * 32).decode())
            assert client.get('/api/wenlu/chat/match1/messages', headers={'x-wenlu-session':tokens['u2']}).status_code == 503
            monkeypatch.setenv('WENLU_MESSAGE_KEY', base64.b64encode(b'k' * 32).decode())
            with sqlite3.connect(path) as db:
                db.execute('DELETE FROM wl_sessions WHERE user_id=?', ('u1',))
            a.send_json({'type':'ping'})
            assert a.receive()['type'] == 'websocket.close'
        assert client.get('/api/wenlu/chat/match1/messages', headers={'x-wenlu-session':tokens['u1']}).status_code == 401
    monkeypatch.delenv('WENLU_MESSAGE_KEY')
    import pytest
    with pytest.raises(RuntimeError, match='Message encryption key'):
        module.initialize()
    monkeypatch.setenv('WENLU_MESSAGE_KEY', base64.b64encode(b'x' * 32).decode())
    with pytest.raises(RuntimeError, match='Message encryption key'):
        module.initialize()


def test_ai_validates_consent_authorization_and_model(tmp_path, monkeypatch):
    path = tmp_path / 'ai.sqlite'
    connection = sqlite3.connect(path)
    connection.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
      CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
      CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);
      CREATE TABLE wl_settings(key TEXT PRIMARY KEY,value TEXT);
      CREATE TABLE wl_attempts(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
      INSERT INTO wl_users VALUES('user','a@example.test');''')
    token = 'd' * 64
    connection.execute('INSERT INTO wl_sessions VALUES(?,?,?)', (hashlib.sha256(token.encode()).hexdigest(), 'user', int(time.time()*1000)+60000))
    connection.commit(); connection.close()
    monkeypatch.setattr(module, 'DB_PATH', str(path)); monkeypatch.setattr(module, 'PREVIEW', True)
    monkeypatch.setenv('AGENT_MODEL','test-model'); monkeypatch.setenv('AGENT_BASE_URL','https://model.example/v1'); monkeypatch.setenv('AGENT_API_KEY','test-key')
    class Response:
        def raise_for_status(self): pass
        def json(self): return {'choices':[{'message':{'content':'建议继续明确目标客户。'}}]}
    class FakeClient:
        def __init__(self, **_kwargs): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *_args): pass
        async def post(self, url, **kwargs):
            assert url == 'https://model.example/v1/chat/completions'
            assert kwargs['json']['model'] == 'test-model'
            return Response()
    monkeypatch.setattr(module.httpx, 'AsyncClient', FakeClient)
    headers = {'origin':'http://testserver', 'x-wenlu-session':token}
    payload = {'messages':[{'role':'user','content':'如何寻找客户？'}], 'consent':True, 'language':'zh'}
    with TestClient(module.app) as client:
        assert client.post('/api/wenlu/ai', json=payload).status_code == 403
        assert client.post('/api/wenlu/ai', headers={'origin':'http://testserver'}, json=payload).status_code == 401
        assert client.post('/api/wenlu/ai', headers=headers, json={**payload,'consent':False}).status_code == 400
        assert client.post('/api/wenlu/ai', headers=headers, json={**payload,'model':'unapproved'}).status_code == 400
        response = client.post('/api/wenlu/ai', headers=headers, json=payload)
        assert response.status_code == 200 and response.json()['text'] == '建议继续明确目标客户。'
        # Unstructured or malformed model output must not become a fabricated card.
        assert client.post('/api/wenlu/ai', headers=headers, json={**payload,'structured':True}).status_code == 503
        original = Response.json
        Response.json = lambda self: {'choices':[{'message':{'content':'{\"reply\":\"想先了解哪类客户？\",\"title\":\"企业获客\",\"summary\":\"正在寻找客户\",\"goal\":\"有获客经验的人\"}'}}]}
        response = client.post('/api/wenlu/ai', headers=headers, json={**payload,'structured':True})
        assert response.status_code == 200 and response.json()['card']['title'] == '企业获客'
        Response.json = original
