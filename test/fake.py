import http.server,json,base64,urllib.parse as u,time,hashlib,urllib.request,threading
P=8791; st={'n':0,'log':[]}
b=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
class H(http.server.BaseHTTPRequestHandler):
  def log_message(s,*a):pass
  def out(s,c,t,ct='application/json'):
    t=t.encode();s.send_response(c);s.send_header('Content-Type',ct);s.send_header('Content-Length',str(len(t)));s.end_headers();s.wfile.write(t)
  def do_GET(s):
    p=u.urlparse(s.path);q=dict(u.parse_qsl(p.query))
    if p.path=='/note': st['q']=q; return s.out(200,'ok')
    if p.path.endswith('/authorize'):
      for k in('client_id','ext_agent_host_id','response_type','redirect_uri','scope','resource','state','nonce','code_challenge','code_challenge_method'): assert q.get(k),k
      assert q['redirect_uri'].startswith('http://127.0.0.1:')
      new=q['client_id']=='dynamic_agent_client'; assert new==('agent_name_hint' in q)
      st['q']=q; print('AUTH new' if new else 'AUTH returning',q['scope'],flush=True)
      if new: 
        try: urllib.request.urlopen(q['redirect_uri']+'?code=evil&state=wrong')
        except Exception as e: print('bad state ->',e.code,flush=True)
      r=urllib.request.urlopen(q['redirect_uri']+'?'+u.urlencode(dict(code='C',state=q['state'],scope=q['scope'],**({'client_id':'oaiapp_1'} if new else {})))).read().decode()
      assert 'kotonoha://back' in r; s.out(200,'ok')
    else:
      if s.headers['Authorization']!='Bearer A%d'%st['n']: return s.out(401,'{"detail":"x"}')
      s.out(200,json.dumps({'models':[{'slug':'big','display_name':'Big','visibility':'list'},{'slug':'hid','visibility':'hide'}]}))
  def do_POST(s):
    d=s.rfile.read(int(s.headers['Content-Length'])).decode()
    if s.path.endswith('/token'):
      f=dict(u.parse_qsl(d)); print('TOKEN',f['grant_type'],flush=True); assert f['client_id']=='oaiapp_1'
      if f['grant_type']=='authorization_code':
        assert base64.urlsafe_b64encode(hashlib.sha256(f['code_verifier'].encode()).digest()).decode().rstrip('=')==st['q']['code_challenge']; assert f['redirect_uri']==st['q']['redirect_uri']
      elif f['refresh_token']!='R%d'%st['n']: return s.out(400,'{"error":"invalid_grant"}')
      st['n']+=1
      s.out(200,json.dumps(dict(access_token='A%d'%st['n'],refresh_token='R%d'%st['n'],expires_in=3600,token_type='Bearer',scope=st['q']['scope'],id_token='x.'+b(dict(iss='http://127.0.0.1:8791',aud='oaiapp_1',nonce=st['q']['nonce'],exp=time.time()+99,email='j@x.y'))+'.z')))
    else:
      if s.headers['Authorization']!='Bearer A%d'%st['n']: return s.out(401,'{"detail":"x"}')
      o=json.loads(d); assert o['store'] is False and o['stream'] is True and set(o)=={'model','instructions','input','store','stream'}
      m=o['model']
      if m=='limit': return s.out(429,'{"error":{"code":"subscription_sharing_usage_limit_exceeded","message":"m"}}')
      ev=[{'type':'response.output_text.delta','delta':'こん'},{'type':'response.output_text.delta','delta':'にちは'}]
      if m!='cut': ev.append({'type':'response.completed'})
      s.out(200,''.join('event: x\ndata: '+json.dumps(e,ensure_ascii=False)+'\n\n' for e in ev),'text/event-stream')
http.server.ThreadingHTTPServer(('127.0.0.1',P),H).serve_forever()
