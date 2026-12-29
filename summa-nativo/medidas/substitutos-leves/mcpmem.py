import subprocess,json,time,os,sys
T=sys.argv[1]
env=dict(PATH=os.environ['PATH'],HOME='/tmp',SUMMA_CONVERSA='x',LEARNING_DESK_ACTIVITY_BRIDGE=json.dumps({"url":"http://127.0.0.1:9/activity","token":"t"}),LEARNING_DESK_CARD_BRIDGE=json.dumps({"url":"http://127.0.0.1:9/activity","token":"t"}),LEARNING_DESK_MATERIAL_BRIDGE=json.dumps({"url":"http://127.0.0.1:9/pdf","token":"t"}),LEARNING_DESK_TUTOR_LANGUAGE='pt-BR')
def go(cmd,extra,n):
  ps=[];t=time.time()
  for i in range(n):
    p=subprocess.Popen(cmd+[T+'/mesa-mcp.mjs'],env={**env,**extra},stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);ps.append(p)
    for m in ({"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"x","version":"1"}}},{"jsonrpc":"2.0","method":"notifications/initialized"},{"jsonrpc":"2.0","id":2,"method":"tools/list"}): p.stdin.write(json.dumps(m)+'\n');p.stdin.flush()
    p.stdout.readline();l=p.stdout.readline()
    if i==0: dt=time.time()-t;tools=len(json.loads(l)['result']['tools'])
  time.sleep(3);s=[]
  for p in ps:
    s.append(sum(int(x.split()[1]) for x in open(f'/proc/{p.pid}/smaps_rollup') if x.startswith('Pss:'))//1024);p.kill()
  print(cmd[0][-30:],'n=',n,'1ª resposta %.0f ms'%(dt*1000),'ferramentas',tools,'PSS MB',s,'soma',sum(s))
for n in (1,4): go(['node'],{},n)
for n in (1,4): go(['/tmp/oc/2.4.6/package/bin/opencode'],{'BUN_BE_BUN':'1'},n)
