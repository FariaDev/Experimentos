import subprocess,os,tempfile,time,re,json,urllib.request,urllib.parse,base64,sys
T='/home/user/Experimentos/summa-nativo/tauri/src-tauri/src'
modo,N=sys.argv[1],int(sys.argv[2])
h=tempfile.mkdtemp();log=open(h+'/log','w+')
env=dict(PATH=os.environ['PATH'],HOME=h,OPENCODE_SERVER_PASSWORD='x',HTTPS_PROXY=os.environ.get('HTTPS_PROXY',''),NO_PROXY='127.0.0.1')
p=subprocess.Popen(['/tmp/oc/2.4.6/package/bin/opencode','serve','--hostname','127.0.0.1','--port','0'],env=env,stdout=log,stderr=log,cwd=h)
while 1:
  m=re.search(r'listening on (http://\S+)',open(h+'/log').read())
  if m:break
  time.sleep(.05)
B=m[1];A='Basic '+base64.b64encode(b'opencode:x').decode()
def req(me,path,body=None):
  r=urllib.request.Request(B+path,method=me,data=json.dumps(body).encode() if body else None,headers={'authorization':A,'content-type':'application/json'})
  try:
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=20) as f:return f.status,f.read().decode()[:300]
  except urllib.error.HTTPError as e:return e.code,e.read().decode()[:300]
def pss(pid):return sum(int(x.split()[1]) for x in open(f'/proc/{pid}/smaps_rollup') if x.startswith('Pss:'))//1024
def kids():return subprocess.run(['pgrep','-P',str(p.pid)],capture_output=True,text=True).stdout.split()
time.sleep(5);print('base',pss(p.pid),'MB')
g=lambda s:json.dumps({"url":"http://127.0.0.1:9/"+s,"token":"t"})
for i in range(N):
  d=f'{h}/w{i}';os.mkdir(d);q='?location[directory]='+urllib.parse.quote(d,safe='')
  c={"type":"local","command":["node",T+"/mesa-mcp.mjs"],"environment":{"SUMMA_CONVERSA":str(i),"LEARNING_DESK_ACTIVITY_BRIDGE":g('activity'),"LEARNING_DESK_CARD_BRIDGE":g('activity'),"LEARNING_DESK_MATERIAL_BRIDGE":g('pdf')},"enabled":True,"codemode":False} if modo=='local' else {"type":"remote","url":"http://127.0.0.1:8599/mcp","headers":{"x-conversa":str(i)},"enabled":True,"codemode":False}
  s=time.time();r=req('PUT','/api/experimental/mcp/mesa'+q,{"config":c})
  for _ in range(60):
    st=req('GET','/api/experimental/mcp'+q)
    if 'connected' in st[1]:break
    time.sleep(.05)
  if i in(0,N-1):print(i,r[0],r[1][:120],st[0],st[1][:160],'%.0f ms'%((time.time()-s)*1000))
time.sleep(4);k=kids();print(modo,N,'opencode',pss(p.pid),'MB; filhos',len(k),[pss(x) for x in k]);
time.sleep(1);p.kill();[subprocess.run(['kill',x]) for x in k]
