# dotykové ovládání: telefon na šířku, víc prstů najednou, chat, konec; a že myš na počítači zůstala beze změny
import os
from zaklad import kod
F=os.environ.get('FOTKY','')
k=kod(8317).replace("viewport={'width':1280,'height':720}","viewport={'width':VW[0],'height':VW[1]},has_touch=VW[2],is_mobile=VW[2],device_scale_factor=2 if VW[2] else 1")
exec("VW=[844,390,True]\n"+k+r"""
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    A=page('Telefon'); J=A.evaluate; w=A.wait_for_timeout; C=A.context.new_cdp_session(A); T={}
    def send(t): C.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in T.items()]}); w(40)
    def dolu(i,x,y): T[i]=(x,y); send('touchStart')
    def hyb(i,x,y): T[i]=(x,y); send('touchMove')
    def pryc(i): x,y=T.pop(i); C.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[{'x':x,'y':y,'id':i}] if T else []}); w(40) # v seznamu je prst, který se zvedá
    krok=lambda n=20:J("n=>{for(let i=0;i<n;i++)step(1/60)}",n)
    foto=lambda n:F and (J("()=>{for(let i=0;i<2;i++)draw(1/60)}"),w(400),A.screenshot(path=F+n+'.jpg',type='jpeg',quality=88,timeout=120000))
    def stred(s): r=J("s=>{const r=$(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]}",s); return r
    ok('pozná telefon',J("Dotyk.on&&document.body.classList.contains('dotyk')&&cfg.q")==1); foto('lobby')
    A.tap('#nav [data-s=set]'); w(300); ok('návod pro dotyk',J("getComputedStyle($('touch')).display+getComputedStyle($('kkeys')).display")=='blocknone'); foto('nastaveni'); A.tap('#back'); w(200)
    A.tap('#go'); w(300); w(2500); J("()=>{for(const e of G.ents.values())if(e.bot)e.prot=1e15}"); krok(5); ok('ve hře bez pauzy',J("G.mode==='play'&&!G.paused&&G.me.alive&&!$('dotyk').hidden")); foto('hra')
    J("()=>{manageBots=()=>{};for(const [k,e] of G.ents)if(e.bot)G.ents.delete(k);G.me.prot=1e15}")
    st="[G.me.x,G.me.z,G.me.yaw,G.me.pitch,G.me.y,G.me.sprint]"; a=J(st); dolu(1,150,250); hyb(1,150,205); krok(30); q=J(st); v=J("(a)=>[(G.me.x-a[0])*-Math.sin(G.me.yaw)+(G.me.z-a[1])*-Math.cos(G.me.yaw)]",a)[0]; ok('levý palec dopředu',v>.8 and abs(q[2]-a[2])<.01,v)
    hyb(1,150,120); krok(20); ok('za okrajem sprint',J("G.me.sprint")); foto('beh')
    a=J(st); dolu(2,600,150); hyb(2,660,150); ok('druhý palec otáčí při běhu',J(st)[2]<a[2]-.2 and J("keys.jy")>.7,J(st)[2]-a[2]); pryc(2)
    f=stred('d_fire'); n=J("G.me.shotAt||0"); a=J(st); dolu(3,f[0],f[1]); krok(6); ok('střílí i za pohybu',J("G.me.shotAt||0")>n and J("keys.fire")); hyb(3,f[0]-50,f[1]); ok('míří během střelby',J(st)[2]>a[2]+.15); foto('strelba'); pryc(3); ok('puštěno',not J("keys.fire")); krok(1)
    j=stred('d_jump'); dolu(4,j[0],j[1]); krok(6); ok('skok',not J("G.me.ground")); pryc(4); pryc(1); ok('páka puštěná',J("keys.jx===0&&keys.jy===0&&!keys.ShiftLeft")); krok(60)
    for i in (2,3,1,0):
        r=J("i=>{const r=document.querySelectorAll('#bar b')[i].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",i); dolu(5,*r); pryc(5); ok('zbraň %d klepnutím'%(i+1),J("i=>G.me.w===G.me.lo[i]",i))
        if i==2: J("hud()"); z=stred('d_aim'); dolu(6,z[0],z[1]); pryc(6); ok('zaměřovač',J("!!G.me.zoom")); foto('odstrelovacka'); dolu(6,z[0],z[1]); pryc(6); ok('zaměřovač pryč',not J("!!G.me.zoom"))
        if i==3: J("()=>{setW(WPN.findIndex(x=>x.arc));hud()}"); krok(60); z=stred('d_aim'); n=J("G.me.shotAt||0"); dolu(6,z[0],z[1]); krok(2); pryc(6); ok('těžký úder',J("G.me.shotAt||0")>n,(J("[G.me.w,G.me.cool,!!WPN[G.me.w].arc,keys.heavy,G.me.shotAt,$('d_aim').hidden]"),n,z))
    J("()=>{const e=G.me,w=WPN.findIndex(x=>x.mag&&!x.zoom);setW(w);e.mag[w]=1;e.ammo[w]=60;hud()}"); z=stred('d_rel'); dolu(6,z[0],z[1]); pryc(6); ok('nabíjení',J("G.me.rel>0"))
    # tlačítka se nepřekrývají, jsou dost velká a celá na obrazovce
    r=J('''()=>{hud();$('d_aim').hidden=$('d_rel').hidden=false;const L=[...document.querySelectorAll('#dotyk button,#dmenu button,#bar b,#vit,#arm')].map(e=>[e.id||e.textContent,e.getBoundingClientRect()]),o=[];for(const [n,a] of L){if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)o.push(n+' ven');if(!['vit','arm'].includes(n)&&Math.min(a.width,a.height)<43)o.push(n+' malé');for(const [m,b] of L)if(m>n&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push(n+' x '+m)}return o}'''); ok('rozložení',not r,r)
    A.tap('#d_chat'); w(200); ok('chat otevřen',J("G.chatting&&document.activeElement===$('say')&&!G.paused")); A.keyboard.type('ahoj'); A.keyboard.press('Enter'); w(300); ok('chat odeslán bez pauzy',J("!G.chatting&&!G.paused&&$('chat').textContent.includes('ahoj')"))
    A.tap('#d_sk'); J("hud()"); ok('skóre',J("!$('board').hidden")); foto('skore'); A.tap('#d_sk'); J("hud()"); ok('skóre pryč',J("$('board').hidden"))
    A.tap('#d_menu'); w(200); ok('pauza',J("G.paused&&!$('pause').hidden")); foto('pauza'); A.tap('#res'); w(200); ok('zpět do hry',J("!G.paused"))
    J("document.fullscreenElement&&document.exitFullscreen()"); w(500); A.set_viewport_size({'width':390,'height':844}); w(300); ok('na výšku výzva otočit',J("getComputedStyle($('otoc')).display")=='grid'); foto('vyska'); A.set_viewport_size({'width':844,'height':390}); w(300); ok('na šířku výzva zmizí',J("getComputedStyle($('otoc')).display")=='none')
    A.tap('#d_menu'); w(200); A.tap('#quit'); w(300); ok('zpět v lobby',J("G.mode==='menu'&&document.body.className==='dotyk'"))
    # počítač
    VW[:]=[1280,720,False]; B=page('Mys'); K=B.evaluate; ok('počítač bez dotyku',not K("Dotyk.on") and K("getComputedStyle($('dotyk')).display")=='none'); B.click('#go'); B.wait_for_timeout(2600); K("()=>{for(let i=0;i<5;i++)step(1/60)}"); K("()=>{G.me.prot=1e15}")
    B.keyboard.down('w'); K("()=>{for(let i=0;i<40;i++)step(1/60)}"); ok('klávesy dál fungují',K("Math.hypot(G.me.vx,G.me.vz)")>3); B.keyboard.up('w')
    y=K("G.me.yaw"); B.mouse.move(500,300); B.mouse.move(560,300); B.mouse.down(); ok('myš míří a střílí',K("G.me.yaw")!=y and K("keys.fire")); B.mouse.up()
    print('CHYBY',bad); S.kill()
""")
