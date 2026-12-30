from zaklad import kod
exec(kod(8304)+"""
    A=page('Adam'); w=lambda t:A.wait_for_timeout(t); J=A.evaluate; bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    sh=lambda n:(J("()=>{lobbyDraw(9);lobbyDraw(9);hud()}"),A.screenshot(path=n))
    w(1500); sh('l0.png'); ok('start: jen panel',J("$('panel').hidden&&L.others.length===0"))
    for i,k in enumerate(('play','shop','inv','top','set')): A.click(f'#nav [data-s={k}]'); w(900); sh(f'l{i+1}.png'); ok(k,J("!$('panel').hidden"),J("[L.tab,[...document.querySelectorAll('#tabs button:not(.off):not([hidden])')].map(b=>b.innerText).join()].join(' | ')"))
    A.click('#back'); ok('zpět',J("$('panel').hidden")); A.click('#nav [data-s=play]'); A.keyboard.press('Escape'); ok('Esc',J("$('panel').hidden"))
    A.click('#nav [data-s=play]'); A.click('#modes [data-m="2"]'); ok('5 serverů AR',J("document.querySelectorAll('.srv').length")==5,J("[...document.querySelectorAll('.srv .tx')].map(b=>b.innerText.replace(/\\\\n/g,' ')).join(' / ')")); A.click('#mksrv'); w(300); ok('mapy',J("[...document.querySelectorAll('#mkkind button:not([hidden])')].map(b=>b.innerText).join()"),J("[...document.querySelectorAll('#mkkind button:not([hidden])')].map(b=>b.innerText).join()")); sh('l6.png')
    ok('mapy starých serverů',J("[0,1,2,3,4,5,6,7,8,9].map(i=>srvOf(i).map[0]+srvOf(i).team).join()")=='p0,p1,z0,z1,s0,s1,c0,c1,s0,z0')
    A.click('#go'); w(2500); print(J("[srvOf(G.srv).name,srvOf(G.srv).mode,G.ready]"))
    J("()=>{const o=performance.now.bind(performance),D=Date.now;window.off=0;performance.now=()=>o()+off;Date.now=()=>D()+off;window.adv=ms=>{for(let i=0;i<ms/16.667;i++){off+=16.667;step(1/60)}};G.paused=false;adv(500)}")
    ok('začátek stejná zbraň',J("[...G.ents.values()].every(e=>e.w===41)"),J("$('b2').textContent")); J("draw(1/60)"); A.screenshot(path='g0.png')
    k="(w)=>{const b=[...G.ents.values()].find(e=>e.bot&&e.alive&&e.k===0)||[...G.ents.values()].find(e=>e.bot);b.alive=true;b.prot=0;G.me.alive=true;kill(b,'me',w??G.me.w,false);step(1/60)}"
    J(k); ok('další zbraň',J("G.me.w")==45,J("$('b1').textContent+' '+$('b2').textContent")); J("()=>{adv(700);G.me.alive||spawn(G.me);adv(20);draw(1/60)}"); A.screenshot(path='g1.png')
    J("()=>{const b=[...G.ents.values()].find(e=>e.bot);b.k=5;b.alive=true;adv(20);kill(b,'me',G.me.lo[3],false);adv(20);window.BB=[b.k,b.lo[0]]}"); ok('smrt nablízko úroveň nechá',J("BB")==[5,19],J("BB")); 
    J("()=>{G.me.k=0;kill(G.me,'b1',41,false);step(1/60)}"); ok('smrt úroveň nemění',J("G.me.k")==0)
    for z in ('41','G.me.lo[3]'):
        J("()=>{G.me.alive||spawn(G.me);G.me.k=4;G.me.prot=0;adv(20);window.W0=G.me.w;kill(G.me,'b1',%s,false);adv(20);window.D=G.me.alive;spawn(G.me);G.me.prot=1e15;adv(20)}"%z); ok('po smrti stejná zbraň i úroveň',J("[D,G.me.k,G.me.w===W0&&W0===LADDER[4],G.me.alive]")==[False,4,True,True],J("[D,G.me.k,G.me.w,W0]"))
    J("()=>{spawn(G.me);G.me.k=15;G.me.prot=1e15;adv(20);for(const e of G.ents.values())if(e.bot)e.k=3;}"); ok('poslední je nablízko',J("G.me.w===pf.lo[3]")); J("()=>{$('mk').hidden=true;draw(1/60)}"); A.screenshot(path='g2.png'); J(k,24); ok('střelou se poslední nepočítá',J("[G.me.k,G.phase]")==[15,'play']); c0=J("pf.coins"); w0=J("pf.stat.w"); J("()=>{G.st.tm=100;window.IP=pf.coins}"); J(k,None); J("adv(100)"); ok('výhra ukončí kolo',J("[G.phase,winner().me,pf.stat.w]")==['end',True,w0],J("[G.phase,winner().text,G.next,G.left]")); J("()=>{G.bt=0;draw(1/60)}"); A.screenshot(path='g3.png')
    J("adv(19000)"); ok('nové kolo od nuly',J("[G.phase,[...G.ents.values()].filter(e=>e.k>3).length,G.me.k]")==['play',0,0],J("G.left")); ok('výhra jen jednou',J("pf.stat.w")==w0)
    # celá kola botů bez hráče
    for m in (2,8,5,11,14):
        J("()=>leave()"); J("m=>start(PERM_KIND.indexOf(m))",m); w(2500); print(J("(m)=>{G.paused=false;for(const e of G.ents.values())if(e.bot)e.k=0;let t=0;while(t<620&&G.phase!=='end'){G.me.prot=1e15;Object.assign(G.me,{y:300,vy:0});adv(1000);t++}return [srvOf(G.srv).map,'konec za s',t,[...G.ents.values()].map(e=>e.k).join()].join(' ')}",m))
    print('CHYBY',bad); b.close()
S.terminate()
""")
