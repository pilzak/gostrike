from zaklad import kod
exec(kod(8301)+"""
    A=page('Adam'); B=page('Bára'); P=(A,B); bad=[]; w=lambda t:A.wait_for_timeout(t)
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    for q in P: q.evaluate("()=>{window.PL=[];const p=Hlaska.play;Hlaska.play=function(k,i,wt){PL.push([k,(i%(HLAS[k]||1)+(HLAS[k]||1))%(HLAS[k]||1)]);return p.call(this,k,i,wt)}}")
    w(800); A.evaluate("()=>{pf.coins=300000;savePf();setTab('holo')}"); w(2500); A.screenshot(path='vt0.png'); A.click('[data-buy=puppet]'); w(700); A.click('[data-buy=zombie]'); w(900); ok('koupeno obojí, dvakrát 140 000',A.evaluate("[pf.coins,HoloNet.sold.join()]")==[20000,'puppet,zombie'],A.evaluate("[pf.coins,HoloNet.sold]"))
    ok('jen nákup nic nepřehraje',A.evaluate("PL.length")==0); A.mouse.click(1000,400)
    A.click('#tholo .hcard:last-of-type .act.gold'); A.wait_for_function('Hlaska.on',timeout=15000); ok('nasazení v lobby pustí hlášku',A.evaluate("[myHolo(),PL.at(-1)[0],Hlaska.on]")==['zombie','zombie',True],A.evaluate("[myHolo(),PL,Hlaska.on,Snd.ctx?.state]")); ok('hudba se ztiší',abs(A.evaluate("Music.want()")-.35*.3)<1e-6); ok('druhý hráč v lobby nic neslyší',B.evaluate("PL.length")==0); w(5200); ok('hláška dohrála',A.evaluate("!Hlaska.on"))
    def run(n):
        for i in range(n):
            for q in P: q.evaluate("()=>{G.paused=false;step(1/30)}")
            A.wait_for_timeout(14)
    A.evaluate("start(0)"); w(2200); B.evaluate("start(0)"); w(2200)
    for q in P: q.evaluate("()=>{botStep=()=>{};document.dispatchEvent(new Event('x'));Snd.start()}")
    run(20); A.evaluate("()=>{G.me.k=25;for(const e of G.ents.values())if(e.bot)e.k=3}"); run(12)
    def konec(): 
        d=A.evaluate("G.left")
        for q in P: q.evaluate("d=>{G.ro-=d+50;G.rk=G.ro+':0'}",d)
        run(6)
    konec(); st=[q.evaluate("[G.phase,Vitez.on?.k,$('vnick').textContent,$('vholo').textContent,PL.at(-1)]") for q in P]; print(st); ok('vítězná scéna oběma stejná',st[0]==st[1] and st[0][1]=='zombie')
    for t in (6,): B.evaluate("t=>{Skin.get('zombie')}",t); w(1500); B.evaluate("t=>{Vitez.t=t;G.bt=0;draw(1/60)}",t); B.screenshot(path='vt1.png')
    print('GL',B.evaluate("R.gl.getError()")); B.set_viewport_size({'width':1024,'height':600}); w(300); B.evaluate("()=>{draw(1/60);draw(1/60)}"); B.screenshot(path='vt2.png'); w(16500); run(20); ok('další kolo scénu schová',[q.evaluate("[G.phase,!!Vitez.on,$('vitez').hidden]") for q in P]==[['play',False,True]]*2)
    # vyhraje někdo bez Holo
    B.evaluate("()=>{G.me.k=40}"); run(12); konec(); ok('bez Holo žádná scéna',[q.evaluate("[G.phase,!!Vitez.on]") for q in P]==[['end',False]]*2,A.evaluate("ranks()[0].name")); A.evaluate("leave()"); print('CHYBY',bad); b.close()
S.terminate()
""")
