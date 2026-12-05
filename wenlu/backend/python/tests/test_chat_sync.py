import hashlib
import sqlite3
import time
import uuid
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module
from wenlu.backend.python.init_db import initialize_sqlite


def test_cursor_sync_recovers_all_messages_and_checks_access(tmp_path,monkeypatch):
    path=tmp_path/'sync.sqlite'; initialize_sqlite(str(path)); now=int(time.time()*1000)
    a,b,other=[str(uuid.uuid4()) for _ in range(3)]; qid,mid,othermid=[str(uuid.uuid4()) for _ in range(3)]
    tokens=['a'*64,'b'*64,'c'*64]
    with sqlite3.connect(path) as c:
        for uid,tok in zip((a,b,other),tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@example.test','hash',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(tok.encode()).hexdigest(),uid,now+60000))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,a,'题目','背景','目标','published',now,now))
        c.execute('INSERT INTO wl_matches VALUES(?,?,?,?,?,?,?)',(mid,qid,a,b,'理由','accepted',now))
        c.execute('INSERT INTO wl_matches VALUES(?,?,?,?,?,?,?)',(othermid,qid,a,other,'理由','accepted',now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    with TestClient(module.app) as client:
        ids=[str(uuid.uuid4()) for _ in range(251)]; foreign=str(uuid.uuid4())
        # Equal timestamps and IDs unrelated to order expose cursor-order mistakes.
        with sqlite3.connect(path) as c:
            for n,msgid in enumerate(ids):
                c.execute('INSERT INTO wl_chat_messages(id,match_id,sender_id,client_id,body,created_at,body_encrypted) VALUES(?,?,?,?,?,?,0)',(msgid,mid,a,'client-'+str(n),str(n),now))
            c.execute('INSERT INTO wl_chat_messages(id,match_id,sender_id,client_id,body,created_at,body_encrypted) VALUES(?,?,?,?,?,?,0)',(foreign,othermid,a,'foreign-1','foreign',now))
        h=lambda i:{'x-wenlu-session':tokens[i]}; url='/api/wenlu/chat/'+mid+'/sync'
        assert client.get(url).status_code==401
        assert client.get(url,headers=h(2)).status_code==404
        assert client.get(url,params={'after':foreign},headers=h(0)).status_code==400
        assert client.get(url,params={'after':'invalid'},headers=h(0)).status_code==400
        result=[];cursor=None
        while True:
            response=client.get(url,params={'after':cursor} if cursor else {},headers=h(1))
            assert response.status_code==200 and response.headers['cache-control']=='no-store'
            data=response.json();result.extend(item['id'] for item in data['messages']);cursor=data['nextCursor']
            if not data['hasMore']: break
        assert result==ids and cursor==ids[-1]
        assert client.get(url,params={'after':cursor},headers=h(1)).json()=={'messages':[],'nextCursor':cursor,'hasMore':False}
        with sqlite3.connect(path) as c:c.execute("UPDATE wl_matches SET status='withdrawn' WHERE id=?",(mid,))
        assert client.get(url,params={'after':cursor},headers=h(1)).status_code==404
