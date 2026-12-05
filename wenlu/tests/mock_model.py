from http.server import HTTPServer,BaseHTTPRequestHandler
import json
class Handler(BaseHTTPRequestHandler):
 def do_POST(self):
  raw=self.rfile.read(int(self.headers['Content-Length']));data=json.loads(raw);system=data['messages'][0]['content']
  if 'fields reply, title, summary, goal' in system: text=json.dumps({'reply':'目标客户具体是哪些企业？','title':'第一批企业客户','summary':'寻找企业客户','goal':'有获客经验的人'},ensure_ascii=False)
  elif 'allowed_topics' in data['messages'][-1]['content']: text=json.dumps({'topics':['客户增长'],'note':'与客户增长相关'},ensure_ascii=False)
  else: text='这个经验与问题相关，请补充实际背景。'
  out=json.dumps({'choices':[{'message':{'role':'assistant','content':text},'finish_reason':'stop'}]},ensure_ascii=False).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(out)));self.end_headers();self.wfile.write(out)
 def log_message(self,*args): pass
HTTPServer(('127.0.0.1',8010),Handler).serve_forever()
