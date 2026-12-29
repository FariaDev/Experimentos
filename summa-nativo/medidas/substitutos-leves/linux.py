import sys,json,base64,threading,http.server,os,subprocess,time
import gi;gi.require_version('Gtk','3.0');gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
os.chdir(''+os.path.dirname(os.path.abspath(__file__))+'')
runs=[l.split() for l in sys.argv[1:]]
class H(http.server.SimpleHTTPRequestHandler):
  extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.wasm':'application/wasm'}
  def translate_path(s,p):
    r=super().translate_path(p); return r if os.path.exists(r) else super().translate_path('/w'+p)
  def log_message(*a):pass
  def do_POST(s):
    d=json.loads(s.rfile.read(int(s.headers['content-length'])));s.send_response(200);s.end_headers()
    if 'png' in d: open(''+os.path.dirname(os.path.abspath(__file__))+'/'+d['name']+'.png','wb').write(base64.b64decode(d['png'].split(',')[1]));return
    if d.get('done'): GLib.timeout_add(3000,fin,d)
    else: print(d,flush=True)
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=S.serve_forever,daemon=True).start()
win=Gtk.OffscreenWindow() if 0 else Gtk.Window();win.set_default_size(1700,1200)
view=None
def webpids():
  o=subprocess.run(['pgrep','-P',str(os.getpid()),'-f','WebKitWebProcess'],capture_output=True,text=True).stdout.split();return o
def nxt():
  global view
  if view: win.remove(view);view.destroy()
  if not runs: Gtk.main_quit();return
  ctx=WebKit2.WebContext.new_ephemeral();view=WebKit2.WebView.new_with_context(ctx);win.add(view);win.show_all();view.load_uri(f'http://127.0.0.1:{S.server_port}/w/index.html?'+runs.pop(0)[0]);return False
def fin(d):
  mem=[int(l.split()[1])//1024 for p in subprocess.run("pgrep -f '[W]ebKitWebProcess'",shell=True,capture_output=True,text=True).stdout.split() for l in open(f'/proc/{p}/smaps_rollup') if l.startswith('Pss:')]
  d['pssMB']=max(mem) if mem else None;d.pop('done');print(json.dumps(d),flush=True);nxt();return False
GLib.idle_add(nxt);GLib.timeout_add_seconds(150,lambda:(print('TIMEOUT',flush=True),Gtk.main_quit()));Gtk.main()
