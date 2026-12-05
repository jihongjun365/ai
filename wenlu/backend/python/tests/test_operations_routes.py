import hashlib
import sqlite3
import time
import uuid

from fastapi.testclient import TestClient
from wenlu.backend.python import app as module
from wenlu.backend.python.init_db import initialize_sqlite


def test_operations_authorization_and_atomic_writes(tmp_path, monkeypatch):
    path = tmp_path/'operations.sqlite'
    initialize_sqlite(str(path))
    owner, peer, admin = [str(uuid.uuid4()) for _ in range(3)]
    qid = str(uuid.uuid4())
    now=int(time.time()*1000)
    tokens=['a'*64,'b'*64,'c'*64]
    with sqlite3.connect(path) as c:
        for uid, token in zip((owner,peer,admin),tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@example.test','pw',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,now+60000))
        c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(peer,'测试','北京','创始人','初创期','企业服务','[]',now))
        c.execute('INSERT INTO wl_profiles VALUES(?,?,?,?,?,?,?,?,?)',(peer,'测试','北京','企业服务','经验','客户增长','',1,now))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'标题','背景','目标','published',now,now))
        c.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
    monkeypatch.setattr(module,'DB_PATH',str(path)); monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_ADMIN_EMAILS',admin+'@example.test')
    def headers(i): return {'origin':'http://testserver','x-wenlu-session':tokens[i]}
    with TestClient(module.app) as c:
        assert c.get('/api/wenlu/admin',headers=headers(0)).status_code==403
        response=c.get('/api/wenlu/admin',headers=headers(2))
        assert response.status_code==200 and response.json()['questions'][0]['id']==qid
        assert response.headers['cache-control']=='no-store'
        assert c.post('/api/wenlu/admin/invite',headers=headers(0),json={'uses':1,'days':7}).status_code==403
        invite=c.post('/api/wenlu/admin/invite',headers=headers(2),json={'uses':1,'days':7})
        assert invite.status_code==200 and invite.json()['code']
        data={'questionId':qid,'recipientId':peer,'reason':'相关经验'}
        assert c.post('/api/wenlu/admin/recommend',headers=headers(0),json=data).status_code==403
        recommendation=c.post('/api/wenlu/admin/recommend',headers=headers(2),json=data)
        assert recommendation.status_code==200
        assert c.post('/api/wenlu/admin/recommend',headers=headers(2),json=data).status_code==409
        assert c.post('/api/wenlu/admin/match',headers=headers(2),json={'questionId':qid,'candidateId':peer,'reason':'相关经验'}).status_code==200
        assert c.post('/api/wenlu/admin/match',headers=headers(2),json={'questionId':qid,'candidateId':peer,'reason':'相关经验'}).status_code==409
        assert len(c.get('/api/wenlu/notifications',headers=headers(1)).json())==1
    with sqlite3.connect(path) as c:
        assert c.execute('SELECT count(*) FROM wl_audit').fetchone()[0]==3
        assert c.execute('SELECT count(*) FROM wl_recommendations').fetchone()[0]==1
