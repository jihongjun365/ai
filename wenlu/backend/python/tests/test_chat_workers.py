"""Real separate processes exercise the transitional shared-file relay."""
import asyncio
import base64
import hashlib
import json
import os
import socket
import sqlite3
import subprocess
import sys
import time
from urllib.request import urlopen

import websockets


def test_cross_worker_relay(tmp_path):
    path = tmp_path / 'workers.sqlite'
    with sqlite3.connect(path) as db:
        db.executescript('''CREATE TABLE wl_users(id TEXT PRIMARY KEY,email TEXT);
          CREATE TABLE wl_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);
          CREATE TABLE wl_matches(id TEXT PRIMARY KEY,owner_id TEXT,candidate_id TEXT,status TEXT);
          INSERT INTO wl_users VALUES('a','a@x'),('b','b@x');
          INSERT INTO wl_matches VALUES('room','a','b','accepted');''')
        for uid, token in [('a', 'a'*64), ('b', 'b'*64)]:
            db.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),uid,int(time.time()*1000)+60000))
    sockets = [socket.socket(), socket.socket()]
    for sock in sockets: sock.bind(('127.0.0.1',0))
    ports = [sock.getsockname()[1] for sock in sockets]
    for sock in sockets: sock.close()
    env = dict(os.environ, WENLU_DB_PATH=str(path), WENLU_PREVIEW_BEARER='1', WENLU_MESSAGE_KEY=base64.b64encode(b'z'*32).decode())
    processes = []
    try:
        for port in ports:
            processes.append(subprocess.Popen([sys.executable,'-m','uvicorn','wenlu.backend.python.app:app','--host','127.0.0.1','--port',str(port)], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        deadline=time.monotonic()+12
        for port in ports:
            while True:
                try:
                    urlopen(f'http://127.0.0.1:{port}/',timeout=1).close()
                except Exception as e:
                    # 404 still proves the HTTP server is ready.
                    if getattr(e,'code',None)==404: break
                    if time.monotonic()>deadline: raise AssertionError('worker failed to start') from e
                    time.sleep(.05)
                else: break
        async def exchange():
            async with websockets.connect(f'ws://127.0.0.1:{ports[0]}/api/wenlu/chat/room/socket',origin=f'http://127.0.0.1:{ports[0]}') as a, websockets.connect(f'ws://127.0.0.1:{ports[1]}/api/wenlu/chat/room/socket',origin=f'http://127.0.0.1:{ports[1]}') as b:
                await a.send(json.dumps({'type':'auth','token':'a'*64})); assert json.loads(await a.recv())['type']=='ready'
                await b.send(json.dumps({'type':'auth','token':'b'*64})); assert json.loads(await b.recv())['type']=='ready'
                await a.send(json.dumps({'type':'message','client_id':'12345678','body':'cross worker'}))
                received = json.loads(await asyncio.wait_for(b.recv(),5))
                assert received['body']=='cross worker'
                await b.send(json.dumps({'type':'message','client_id':'87654321','body':'reply'}))
                while True:
                    reply=json.loads(await asyncio.wait_for(a.recv(),5))
                    if reply.get('body')=='reply': break
        asyncio.run(exchange())
        with sqlite3.connect(path) as db:
            assert db.execute('select count(*) from wl_chat_messages where body_encrypted=1').fetchone()[0] == 2
            assert all('cross worker' not in row[0] and 'reply' not in row[0] for row in db.execute('select body from wl_chat_messages'))
    finally:
        for process in processes: process.terminate()
        for process in processes: process.wait(timeout=5)
