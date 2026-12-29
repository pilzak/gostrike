from zaklad import kod
exec(kod(8302)+"""
    A=page('Adam'); A.on('pageerror',lambda e:print('ERR',str(e)[:900])); w=lambda t:A.wait_for_timeout(t); bad=[]; J=A.evaluate
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    J("()=>{pf.coins=0;savePf()}"); J("setTab('play')"); A.click('#tabs [data-t=mis]'); w(900); A.screenshot(path='m1.png')
    ok('7 misí',J("document.querySelectorAll('.mis').length")==7); ok('nejtěžší 10000',J("document.querySelectorAll('.mis')[6].querySelector('.coin').textContent").replace(chr(160),'')=='+10000')
    # skutečná hra: vyřazení přes onDeath
    J("()=>{HoloNet.on={};start(2)}"); w(2500)
    r=J("()=>{for(let i=0;i<20;i++){G.paused=false;step(1/30)}const B=[...G.ents.values()].find(e=>e.bot);const real=misList;window.T=[['k',3],['hs',1],['sn',1],['ml',1],['sec',1],['go',1],['d3',1]];pf.mis=cleanMis({});const o={};for(const [w,h] of [[3,1],[0,0],[7,0],[1,0],[1,0]]){B.alive=true;const c={};const m=misAdd;onDeath(B,G.me,w,h);}return [G.st.k,JSON.stringify(pf.mis),misList('d',misNow('d')),misList('w',misNow('w'))]}"); print(r)
    m=json.loads(r[1]); exp=dict(k=5,hs=1,sn=1,ml=1,sec=1,go=1,d3=1); ok('postup z vyřazení sedí',all(m[g]['p'][i]==min(q['n'],exp.get(q['k'],0)) for g,l in (('d',r[2]),('w',r[3])) for i,q in enumerate(l)))
    J("()=>{G.st.tm=300;G.st.dm=1234;settle(true)}"); m=J("pf.mis"); exp.update(dm=1234,tm=5,m=1,win=1); ok('postup po zápase sedí',all(abs(m[g]['p'][i]-min(q['n'],exp.get(q['k'],0)))<.2 for g,l in (('d',r[2]),('w',r[3])) for i,q in enumerate(l)),str(m)); J("()=>leave()"); w(800)
    # splnění všech
    J("()=>{pf.coins=0;misAdd({k:1e3,hs:1e3,as:1e3,sn:1e3,sec:1e3,ml:1e3,d3:1e3,go:1e3,dm:1e6,tm:1e3,m:99,win:99});setTab('mis')}"); w(300); ok('7 k vyzvednutí',J("$('misn').textContent")=='7'); A.screenshot(path='m2.png')
    J("()=>{window.B0=[...document.querySelectorAll('.mis .act')][6]}"); A.click('.mis:last-of-type .act'); ok('10000 připsáno',J("pf.coins")==10000,J("pf.coins")); J("()=>B0.click()"); ok('podruhé nic',J("pf.coins")==10000)
    A.reload(); A.wait_for_function("typeof G!=='undefined'&&G.cam",timeout=60000); w(1200); ok('po načtení drží',J("[pf.coins,misReady()]")==[10000,6])
    J("()=>setTab('mis')"); w(300); A.screenshot(path='m3.png')
    # další den a týden
    J("()=>{const D=Date;const o=864e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}};pf.mis.w.n+=0;misRoll();misUi()}"); wk=J("misNow('w')-pf.mis.w.n"); ok('druhý den: denní nové, 3000 za nevyzvednuté',J("[pf.coins,pf.mis.d.p.join()]")==[13000,'0,0,0'],J("[pf.coins,pf.mis.d.p.join(),pf.mis.w.p.join()]"))
    J("()=>{const D=Date;const o=7*864e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}};misRoll();misUi()}"); ok('další týden: +15000 za zbytek',J("[pf.coins,pf.mis.w.p.join()]")==[28000,'0,0,0,0'],J("pf.coins"))
    ok('sloučení dvou počítačů',J("()=>{const a=cleanMis({d:{n:5,p:[1,9,0],c:[0,1,0]},w:{n:3,p:[1,1,1,1],c:[]}}),b=cleanMis({d:{n:5,p:[4,2,0],c:[1,0,0]},w:{n:2,p:[9,9,9,9],c:[]}});const m=misMerge(a,b);return m.d.p.join()+'|'+m.d.c.join()+'|'+m.w.n+m.w.p.join()}")=='4,9,0|1,1,0|31,1,1,1')
    ok('poškozený profil',J("()=>JSON.stringify(cleanMis({d:{n:'x',p:3},w:null}).d.p)")=='[0,0,0]')
    for l in (1,2): J("l=>{setLang(l);setTab('mis')}",l); w(300); A.screenshot(path=f'm{3+l}.png')
    A.set_viewport_size({'width':1000,'height':620}); w(300); A.screenshot(path='m6.png'); print('CHYBY',bad); b.close()
S.terminate()
""")
