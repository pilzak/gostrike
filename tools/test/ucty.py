# účty, posílání coinů a chat: server běží proti malé náhradě databáze, skutečné účty se nedotkne
import json, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zaklad import kod
DB = {}; LOCK = threading.Lock()
class Upstash(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        a = json.loads(self.rfile.read(int(self.headers['Content-Length']))); c, k = a[0], a[1]; out = None
        with LOCK:
            if c in ('GET', 'GETEX'): out = DB.get(k)
            elif c == 'SET':
                if 'NX' in a[3:] and k in DB: out = None
                else: DB[k] = a[2]; out = 'OK'
            elif c == 'GETDEL': out = DB.pop(k, None)
            elif c == 'DEL': out = int(DB.pop(k, None) is not None)
            elif c == 'HSET': DB.setdefault(k, {}).update(zip(a[2::2], a[3::2])); out = 1
            elif c == 'HDEL': [DB.get(k, {}).pop(x, None) for x in a[2:]]; out = 1
            elif c == 'HGETALL': out = [y for x in DB.get(k, {}).items() for y in x]
            else: out = 1
        b = json.dumps({'result': out}).encode(); self.send_response(200); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
ThreadingHTTPServer.allow_reuse_address = True
threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', 8391), Upstash).serve_forever, daemon=True).start()
exec(kod(8309).replace("env={", "env={'UPSTASH_REDIS_REST_URL':'http://127.0.0.1:8391','UPSTASH_REDIS_REST_TOKEN':'x',") + """
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    def do(q,f,t=9000):
        for _ in range(t//150):
            if q.evaluate(f): return True
            q.wait_for_timeout(150)
        return False
    def ready(q): q.wait_for_function("typeof G!=='undefined'&&G.cam&&netOn()&&typeof HoloNet.cb==='function'",timeout=60000); q.evaluate("window.requestAnimationFrame=()=>0")
    def ucet(q,jmeno,heslo,n): # n: 0 přihlásit, 1 vytvořit
        q.wait_for_function("!$('sh').firstChild.hidden"); q.evaluate("()=>$('sh').firstChild.click()"); I=q.locator('#odlg input'); I.nth(0).fill(jmeno); I.nth(1).fill(heslo)
        with q.expect_navigation(timeout=20000): q.locator('#odlg .acts button').nth(n).click()
        ready(q)
    B=page('Bára'); ready(B); A=page('Adam'); ready(A); w=A.wait_for_timeout
    # host si koupí Holo, nasadí ho a založí si účet: skin mu musí zůstat na těle a vidí ho i ostatní
    A.evaluate("()=>{pf.coins=150000;pf.stat.m=1;pf.stat.k=5;savePf();holoAsk('buy','zombie')}"); ok('koupeno',do(A,"pf.own['holo.1']===1")); A.evaluate("holoAsk('equip','zombie')"); ok('nasazeno',do(A,"myHolo()==='zombie'"))
    ucet(A,'Adam_1','heslo-adam',1); ok('účet má postup hosta',do(A,"pf.coins===10000&&pf.own['holo.1']===1&&!pf.own.x"),A.evaluate("[pf.coins,cfg.nick]"))
    ok('Holo skin zůstal po založení účtu nasazený',do(A,"myHolo()==='zombie'&&HoloNet.sold.includes('zombie')",14000),A.evaluate("[HoloNet.on,HoloNet.sold]")); ok('vidí ho i ostatní',do(B,"HoloNet.on['%s']==='zombie'"%A.evaluate("myPid()"),3000)); pid=A.evaluate("myPid()")
    ok('skin je uložený pod účtem',any(w(300) is None and 'zombie' in str(json.loads(DB.get('holo','{}')).get(pid)) for _ in range(20)))
    # druhý počítač se stejným účtem
    A2=page('Adam2'); ready(A2); ucet(A2,'adam_1','heslo-adam',0); ok('na druhém počítači je všechno',do(A2,"pf.coins===10000&&pf.own['holo.1']===1&&cfg.nick==='Adam_1'"),A2.evaluate("[pf.coins,cfg.nick]")); ok('první počítač ví, že se neukládá',do(A,"$('note').textContent.includes('otevřel jinde')"))
    # coiny dostane jen okno, které se ukládá; opakovaně, protože dřív záleželo na náhodném čísle spojení
    for i in range(4):
        B.evaluate("()=>{pf.coins=1000;savePf()}"); B.evaluate("p=>sendCoins(p,100,'Adam_1')",pid); ok('převod potvrzen',do(B,"pf.tx.length===0"))
        a=A2.evaluate("pf.coins"); ok('coiny přišly do okna, které se ukládá',a==10100+i*100,(a,A.evaluate("pf.coins")))
        A2.reload(); ready(A2)
    w(3500); d=[json.loads(v) for k,v in DB.items() if k.startswith('hra:')]; ok('v databázi jsou všechny coiny',d and d[0]['coins']==10400,d and d[0]['coins'])
    # chat a změna hesla
    B.evaluate("say('Ahoj všichni')"); ok('chat dorazí',do(A2,"Soc.log.some(m=>m.s==='Ahoj všichni'&&m.n==='Bára')"))
    r=A2.evaluate("async()=>{$('sh').firstChild.click();document.querySelector('#odlg .acts button').click();const I=document.querySelectorAll('#odlg input');I[0].value='spatne-heslo';I[1].value='nove-heslo-1';document.querySelector('#odlg form').requestSubmit();await new Promise(r=>setTimeout(r,1500));return document.querySelector('#odlg [role=alert]').textContent}"); ok('špatné heslo se nepřijme',bool(r),r)
    A2.evaluate("async()=>{document.querySelectorAll('#odlg input')[0].value='heslo-adam';document.querySelector('#odlg form').requestSubmit()}"); ok('heslo změněno',do(A2,"!document.getElementById('odlg')")); A2.evaluate("()=>{pf.coins=777;savePf()}"); w(4500); d=[json.loads(v) for k,v in DB.items() if k.startswith('hra:')]; ok('po změně hesla se dál ukládá',d[0]['coins']==777,d[0]['coins'])
    # stav hráče se vejde do limitu i s dlouhými zprávami v azbuce, jinak by ostatním zamrzl
    for q in (A2,B): q.evaluate("start(4)")
    for _ in range(60):
        for q in (A2,B): q.evaluate("()=>{G.paused=false;step(1/30)}")
        w(45)
    for q in (A2,B): q.evaluate("()=>{G.me.k=60;G.me.d=1}")
    for _ in range(25):
        for q in (A2,B): q.evaluate("()=>{G.paused=false;G.me.alive=true;G.me.hp=100;G.me.prot=now()+9999;G.me.d=1;G.me.k=60;step(1/30)}")
        w(45)
    r=[q.evaluate("[winner().me,ranks()[0].name]") for q in (A2,B)]; ok('při úplné shodě vidí oba stejného vítěze',r[0][1]==r[1][1] and r[0][0]!=r[1][0],r)
    r=A2.evaluate('''async()=>{const c=Net.chan;let bad=0,top=0;const o=c.presence.bind(c);c.presence=async d=>{top=Math.max(top,bytes(d));try{await o(d)}catch{bad++}};G.host=true;for(let i=0;i<3;i++)put('m',3,'Щ'.repeat(120));
        for(let x=0;x<=20;x+=2)for(let f=0;f<=8;f+=2)for(let q=0;q<=14;q++){for(const k of 'xfq')ring[k].length=0;const M=Net.my;for(let i=0;i<x;i++)put('x',20,M,M,44,38,1,-12.5,13.5,-12.5);for(let i=0;i<f;i++)put('f',8,M,M,38,1,[M,M]);for(let i=0;i<q;i++)put('q',14,M,38,-22.5,11.5,-22.5,-3.125,-1.125,120.5);netSend(true);await 0}
        for(const k of 'xfqm')ring[k].length=0;return [bad,top]}'''); ok('stav se odešle i s dlouhými zprávami v azbuce',r[0]==0,r)
    print('CHYBY',bad); b.close()
S.terminate()
""")
