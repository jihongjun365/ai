import base64
import hashlib
import sqlite3
import time
import uuid
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module
from wenlu.backend.python.init_db import initialize_sqlite


def test_private_group_requires_acceptance_and_encryption(tmp_path,monkeypatch):
    path=tmp_path/'social.sqlite';initialize_sqlite(str(path))
    ids=[str(uuid.uuid4()) for _ in range(4)]; owner,peer,third,outsider=ids
    tokens=[ch*64 for ch in 'abcd'];now=int(time.time()*1000);qid=str(uuid.uuid4())
    with sqlite3.connect(path) as c:
        for uid,tok in zip(ids,tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@test.example','hash',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(tok.encode()).hexdigest(),uid,now+60000))
            c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(uid,'测试'+uid[:4],'北京','创始人','初创期','企业服务','[]',now))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'标题','背景','目标','published',now,now))
        for peer_id in (peer,third):
            c.execute('INSERT INTO wl_matches VALUES(?,?,?,?,?,?,?)',(str(uuid.uuid4()),qid,owner,peer_id,'理由','accepted',now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_MESSAGE_KEY',base64.b64encode(b'x'*32).decode())
    headers=lambda i:{'origin':'http://testserver','x-wenlu-session':tokens[i]}
    with TestClient(module.app) as c:
        assert c.get('/api/wenlu/social/contacts').status_code==401
        contacts=c.get('/api/wenlu/social/contacts',headers=headers(0)).json()
        assert {x['id'] for x in contacts}=={peer,third}
        assert c.post('/api/wenlu/social/follow',headers=headers(0),json={'userId':outsider,'enabled':True}).status_code==404
        assert c.post('/api/wenlu/social/follow',headers=headers(0),json={'userId':peer,'enabled':True}).status_code==200
        assert any(x['id']==peer and x['followed'] for x in c.get('/api/wenlu/social/contacts',headers=headers(0)).json())
        assert not any(x['followed'] for x in c.get('/api/wenlu/social/contacts',headers=headers(1)).json())
        assert c.post('/api/wenlu/social/groups',headers=headers(0),json={'name':'讨论','userIds':[peer,outsider]}).status_code==400
        assert c.post('/api/wenlu/social/groups',headers=headers(0),json={'name':'讨论','userIds':[peer,peer]}).status_code==400
        created=c.post('/api/wenlu/social/groups',headers=headers(0),json={'name':'讨论','userIds':[peer,third]})
        assert created.status_code==200;gid=created.json()['id']; url=f'/api/wenlu/social/groups/{gid}/messages'
        assert c.get(url,headers=headers(1)).status_code==404
        assert c.get('/api/wenlu/social/groups',headers=headers(3)).json()==[]
        send=lambda i,body,cid: c.post('/api/wenlu/social/groups/messages',headers=headers(i),json={'id':gid,'clientId':cid,'body':body})
        early=str(uuid.uuid4()); assert send(0,'加入前的私信',early).status_code==200
        assert c.post('/api/wenlu/social/groups/decision',headers=headers(1),json={'id':gid,'action':'accept'}).status_code==200
        assert c.get(url,headers=headers(1)).json()==[]
        assert c.post('/api/wenlu/social/groups/decision',headers=headers(2),json={'id':gid,'action':'reject'}).status_code==200
        assert c.get(url,headers=headers(2)).status_code==404
        cid=str(uuid.uuid4());first=send(1,'群消息测试',cid);assert first.status_code==200
        assert send(1,'群消息测试',cid).json()==first.json()
        assert c.get(url,headers=headers(0)).json()[-1]['body']=='群消息测试'
        with sqlite3.connect(path) as db:
            stored=db.execute('SELECT body,body_encrypted FROM wl_group_messages WHERE client_id=?',(cid,)).fetchone()
            assert stored[0]!='群消息测试' and stored[1]==1
            assert db.execute('SELECT count(*) FROM wl_group_messages WHERE client_id=?',(cid,)).fetchone()[0]==1
        assert c.post('/api/wenlu/social/groups/decision',headers=headers(1),json={'id':gid,'action':'leave'}).status_code==200
        assert send(1,'不能发送',str(uuid.uuid4())).status_code==404
        assert c.get(url,headers=headers(1)).status_code==404
        monkeypatch.delenv('WENLU_MESSAGE_KEY')
        assert c.post('/api/wenlu/social/groups',headers=headers(0),json={'name':'无密钥','userIds':[peer]}).status_code==503
