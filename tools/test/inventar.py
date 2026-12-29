from zaklad import kod
exec(kod(8303)+"""
    A=page('Adam'); A.on('pageerror',lambda e:print('ERR',str(e)[:900])); w=lambda t:A.wait_for_timeout(t); bad=[]
    def ok(n,c):
        print('OK ' if c else 'CHYBA',n); c or bad.append(n)
    N="document.querySelectorAll('#grid button').length"
    names="()=>[...document.querySelectorAll('#grid button')].map(b=>b.querySelector('b').textContent+'|'+b.querySelector('.vn').textContent)"
    A.evaluate("()=>{pf.coins=69000;savePf();L.slot='prim';setTab('inv')}"); w(2500)
    ok('záložek je 10',A.evaluate("document.querySelectorAll('#tabs button').length")==10)
    ok('inventář má všech 9 přihrádek',A.evaluate("document.querySelectorAll('#slots button').length")==9)
    ok('nový hráč má jednu základní zbraň',A.evaluate(names)==['Pulsar-9|Původní']); print(A.evaluate(names)); A.screenshot(path='i1.png')
    A.evaluate("()=>setTab('arms')"); w(2500); n=A.evaluate(names); ok('ve zbraních není vlastněná',not any(x=='Pulsar-9|Původní' for x in n) and any(x.startswith('Bruncvík') for x in n)); k=len(n)
    A.evaluate("()=>{const b=[...document.querySelectorAll('#grid button')].find(b=>b.querySelector('b').textContent==='Bruncvík'&&b.querySelector('.vn').textContent==='Původní');b.scrollIntoView();b.click()}"); w(1500); A.evaluate("lobbyDraw(1/30)"); A.screenshot(path='i2.png'); A.click('#buy'); w(600); A.screenshot(path='i3.png')
    ok('koupeno a nasazeno',A.evaluate("[pf.coins,pf.lo[0]]")==[9000,41]); n=A.evaluate(names); ok('z obchodu zmizela',len(n)==k-1 and 'Bruncvík|Původní' not in n); print('hláška',A.evaluate("document.body.innerText.match(/.*koupeno.*/)?.[0]"))
    ps=A.evaluate("()=>{const o={};for(const s in ARMS)o[s]=ARMS[s].filter(a=>a.p).map(a=>a.p);o.vystroj=GS.map(s=>[Math.min(...GEAR[s].filter(g=>g.p).map((g)=>priceV(s,GEAR[s].indexOf(g),0))),Math.max(...GEAR[s].map((g,i)=>priceV(s,i,0)))]);return o}"); print(ps); ok('nejlevnější zbraň',min(min(v) for k,v in ps.items() if k!='vystroj')==11000)
    A.evaluate("()=>setTab('holo')"); w(2500); ok('na Holo chybí',A.evaluate("[document.querySelector('[data-buy=zombie]').disabled,document.querySelector('[data-buy=zombie]').textContent]")[0]); print(A.evaluate("document.querySelector('[data-buy=zombie]').textContent"))
    A.evaluate("()=>{pf.coins=150000;savePf();holoUi()}"); w(1500); A.screenshot(path='i5h.png'); print(A.evaluate("document.querySelector('[data-buy=zombie]').textContent")); A.click('[data-buy=zombie]'); w(900); ok('Holo koupeno a strženo jednou',A.evaluate("[pf.coins,!!HoloNet.sold?.includes('zombie'),pf.own['holo.1']]")==[10000,True,1])
    A.click('#tholo .hcard:last-of-type .act'); w(2500); ok('Holo nasazeno',A.evaluate("myHolo()")=='zombie'); A.screenshot(path='i6h.png'); A.evaluate("()=>{holoAsk('equip','')}")
    A.reload(); A.wait_for_function("typeof G!=='undefined'&&G.cam",timeout=60000); w(2500); ok('po načtení se znovu nestrhne',A.evaluate("[pf.coins,!!HoloNet.sold?.includes('zombie')]")==[10000,True])
    A.evaluate("()=>{L.slot='prim';setTab('inv')}"); w(1500); ok('je v inventáři',sorted(A.evaluate(names))==['Bruncvík|Původní','Pulsar-9|Původní']); A.screenshot(path='i4.png')
    A.evaluate("()=>[...document.querySelectorAll('#grid button')].find(b=>b.querySelector('b').textContent==='Pulsar-9').click()"); w(300); ok('klik v inventáři nasadí',A.evaluate("pf.lo[0]")==1)
    # vše vykoupeno
    A.evaluate("()=>{for(let i=0;i<ARMS.prim.length;i++)for(let v=0;v<vars('prim',i);v++)if(!hasV('prim',i,v)){pf.coins=99999;L.prev=null;const p={s:'prim',i,v};}setTab('gear')}"); w(800); ok('výstroj bez vlastněných',A.evaluate("L.cards.every(q=>!hasV(q.s,q.i,q.v))")); A.evaluate("()=>{L.slot='glass';setTab('inv')}"); 
    A.reload(); A.wait_for_function("typeof G!=='undefined'&&G.cam",timeout=60000); ok('po načtení drží',A.evaluate("pf.lo[0]===1&&hasV('prim',ARMS.prim.findIndex(a=>a.w===41),0)"))
    # hudba
    ok('výchozí 35 % a 5 %',A.evaluate("[cfg.mus,cfg.musg]")==[.35,.05]); A.evaluate("setTab('play')"); A.click('#tabs button'); 
    try: A.wait_for_function("Music.g",timeout=20000)
    except Exception as e: print('hudba nenačtena',str(e)[:80])
    w(3500); g=A.evaluate("Music.g&&[Music.g.gain.value,Snd.ctx.state,Music.g.context.currentTime]"); print('lobby hlasitost',g); ok('lobby hraje',g and abs(g[0]-.35)<.03)
    A.screenshot(path='i5.png'); A.evaluate("setTab('set')"); A.click('#mus'); w(3000); ok('tlačítko vypne',A.evaluate("cfg.mus===0&&Music.g.gain.value<.02")); A.click('#mus'); ok('a zapne',A.evaluate("cfg.mus")==.35)
    A.evaluate("()=>{HoloNet.on={};start(2)}"); w(5000); g=A.evaluate("Music.g.gain.value"); print('ve hře',g); ok('ve hře 5 %',abs(g-.05)<.02)
    A.evaluate("()=>{const i=$('o_musg');i.value=.2;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}"); ok('posuvník',A.evaluate("cfg.musg===.2&&$('v_musg').textContent")=='20 %')
    A.evaluate("()=>lobby()"); w(500)
    for l,t in ((1,'Inventory'),(2,'Інвентар')): A.evaluate("l=>{setLang(l);setTab('inv')}",l); x=A.evaluate("document.querySelector('[data-t=inv]').textContent"); ok('jazyk '+t,x==t)
    A.set_viewport_size({'width':1100,'height':620}); w(500); A.screenshot(path='i6.png')
    print('CHYBY',bad); b.close()
S.terminate()
""")
