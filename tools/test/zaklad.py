# společný začátek testů: spustí server a dá funkce page() a run()
import os
APP = os.environ.get("APP") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "app")
KOD = r'''import subprocess,os,time,json,socket
from playwright.sync_api import sync_playwright
def srv(): 
    p=subprocess.Popen([APP],env={'PORT':'PORT_','OWNER_KEY':'tajne-heslo-1'},stdout=subprocess.DEVNULL,stderr=open('srv.log','a')); time.sleep(2.5); return p
S=srv(); U='http://localhost:PORT_/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    net={}
    def page(n,own=False):
        c=b.new_context(viewport={'width':1280,'height':720},locale='cs-CZ'); c.add_init_script("localStorage.setItem('odpal.intro','1')"); c.route('**/fonts.g*/**',lambda r:r.abort()); q=c.new_page(); net[n]=[0,0]
        q.on('pageerror',lambda e:print(n,'ERR',str(e)[:300])); q.on('console',lambda m:m.type=='error' and 'fonts' not in m.text and 'ERR_FAILED' not in m.text and 'WebSocket' not in m.text and print(n,m.text[:200]))
        def ws(w): w.on('framereceived',lambda f:net[n].__setitem__(0,net[n][0]+len(f))); w.on('framesent',lambda f:net[n].__setitem__(1,net[n][1]+len(f)))
        q.on('websocket',ws); q.goto(U+('#majitel' if own else '')); q.wait_for_function("typeof G!=='undefined'&&G.cam",timeout=60000); q.evaluate("window.requestAnimationFrame=()=>0"); q.evaluate("n=>{cfg.nick=n;saveCfg();lobbyHello()}",n); return q
'''
def kod(port): return 'APP=%r\n' % os.path.abspath(APP) + KOD.replace('PORT_', str(port))
