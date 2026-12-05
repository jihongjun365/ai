import hashlib
import sqlite3
import time
import uuid
from fastapi.testclient import TestClient
from wenlu.backend.python import app as module
from wenlu.backend.python.init_db import initialize_sqlite


def test_preview_simulation_is_explicit_and_never_calls_vendor(tmp_path,monkeypatch):
    path=tmp_path/'simulation.sqlite';initialize_sqlite(str(path));now=int(time.time()*1000)
    owner,peer=[str(uuid.uuid4()) for _ in range(2)];qid,rid=[str(uuid.uuid4()) for _ in range(2)];tokens=['a'*64,'b'*64]
    with sqlite3.connect(path) as c:
        for uid,tok in zip((owner,peer),tokens):
            c.execute('INSERT INTO wl_users VALUES(?,?,?,?)',(uid,uid+'@test.example','hash',now))
            c.execute('INSERT INTO wl_sessions VALUES(?,?,?)',(hashlib.sha256(tok.encode()).hexdigest(),uid,now+60000))
            c.execute('INSERT INTO wl_onboarding VALUES(?,?,?,?,?,?,?,?)',(uid,'测试','北京','创始人','初创期','企业服务','["客户增长"]',now))
        c.execute('INSERT INTO wl_questions VALUES(?,?,?,?,?,?,?,?)',(qid,owner,'如何找到企业客户','测试背景','找经验者','published',now,now))
        c.execute('INSERT INTO wl_question_permissions VALUES(?,1)',(qid,))
        c.execute('INSERT INTO wl_recommendations VALUES(?,?,?,?,?)',(rid,qid,peer,'测试',now))
    monkeypatch.setattr(module,'DB_PATH',str(path));monkeypatch.setattr(module,'PREVIEW',True)
    monkeypatch.setenv('WENLU_PREVIEW_BEARER','1');monkeypatch.setenv('WENLU_AI_SIMULATION','1')
    def forbidden(*_args,**_kwargs): raise AssertionError('Simulation must not call a vendor')
    monkeypatch.setattr(module.httpx,'AsyncClient',forbidden)
    h=lambda i:{'origin':'http://testserver','x-wenlu-session':tokens[i]}
    with TestClient(module.app) as c:
        data={'messages':[{'role':'user','content':'如何找到企业客户？'}],'consent':True,'structured':True,'language':'zh'}
        result=c.post('/api/wenlu/ai',headers=h(0),json=data)
        assert result.status_code==200 and result.json()['simulated'] is True
        assert '模拟回复' in result.json()['text'] and result.json()['card']['summary']=='如何找到企业客户？'
        assert c.get('/api/wenlu/state',headers=h(0)).json()['aiSimulation'] is True
        result=c.post('/api/wenlu/recommendation/analyze',headers=h(0),json={'id':qid,'consent':True})
        assert result.json()['simulated'] is True and result.json()['topics']==['客户增长']
        result=c.post('/api/wenlu/answers/check',headers=h(1),json={'id':rid,'body':'测试回答','consent':True})
        assert result.status_code==200 and result.json()['simulated'] is True and '模拟检查' in result.json()['feedback']
        check_id=result.json()['checkId']
        assert c.post('/api/wenlu/answers',headers=h(1),json={'id':rid,'body':'测试回答','checkId':check_id,'confirmed':True}).status_code==200
        intro=c.post('/api/wenlu/intro/request',headers=h(1),json={'recommendationId':rid,'message':'测试交流','consent':True})
        assert intro.status_code==200
        iid=intro.json()['id']
        assert c.post('/api/wenlu/intro/decision',headers=h(0),json={'id':iid,'action':'accept','consent':True}).status_code==200
        assert c.get('/api/wenlu/chat/'+iid+'/messages',headers=h(0)).status_code==200
        with c.websocket_connect('/api/wenlu/chat/'+iid+'/socket',headers={'origin':'http://testserver'}) as ws:
            ws.send_json({'type':'auth','token':tokens[0]})
            assert ws.receive_json()['type']=='ready'
            ws.send_json({'type':'message','client_id':'testclientid123','body':'测试消息'})
            assert ws.receive_json()['body']=='测试消息'
        assert c.get('/api/wenlu/chat/'+iid+'/messages',headers=h(1)).json()[-1]['body']=='测试消息'
        monkeypatch.setattr(module,'PREVIEW',False)
        assert not module.simulation_enabled()
