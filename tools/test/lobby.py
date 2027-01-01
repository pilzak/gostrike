# lobby na telefonech a tabletu: nic se nepřekrývá ani nepřetéká; k tomu hlasitost po načtení, čas ze zavřeného okna, tabulka a psaní v dalším zápase
import os
from zaklad import kod
F=os.environ.get('FOTKY','')
exec(kod(8318)+r"""
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x if not c else ''); c or bad.append(n)
    hotovo="typeof G!=='undefined'&&G.cam"
    A=page('Adam'); J=A.evaluate; w=A.wait_for_timeout
    J("()=>{cfg.vol=0;saveCfg()}"); A.reload(); A.wait_for_function(hotovo); A.click('#nav [data-s=play]'); w(300); ok('vypnutý zvuk platí i v lobby',J("Snd.out.gain.value")==0); J("()=>{cfg.vol=.6;saveCfg()}")
    krok="()=>{for(let i=0;i<5;i++)step(1/60);hud()}"
    J("start(4)"); w(3000); J(krok); J("()=>{for(let i=0;i<2400;i++){G.act=now();step(1/60)}notePend()}"); A.reload(); A.wait_for_function(hotovo); w(300); t=J("pf.stat.t"); ok('odehraný čas po zavření okna',35<=t<=50,t)
    J("start(4)"); w(3000); J(krok); A.keyboard.press('t'); J("()=>{G.board=true}"); J("leave()"); J("start(4)"); w(3000); J(krok); ok('nový zápas bez tabulky a psaní',J("!G.board&&$('board').hidden&&!G.chatting&&$('say').hidden")); J("leave()")
    J("()=>{for(const k in PIC)delete PIC[k];arenaPics();start(4)}"); w(3000); J("leave()")
    for _ in range(40):
        if J("Object.keys(PIC).length===ARENAS.length"): break
        w(500)
    ok('obrázky map i po rychlém startu',J("Object.keys(PIC).length===ARENAS.length"),J("Object.keys(PIC)"))
    ok('žebříček se nejdřív načítá',J("()=>{Top.rows=[];setTab('home');setTab('top');return $('ttop').textContent.includes(tr('top.load'))}"))
    # co z tlačítek mimo posuvnou část leží přes jiné, co je mimo obrazovku a které odměně u mise nestačí místo
    FIT='''()=>{const o=[],T=[...document.querySelectorAll('#menu button')].filter(e=>e.offsetParent&&!e.closest('.body')).map(e=>[e.id||e.textContent,e.getBoundingClientRect()]);for(const [n,a] of T){if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)o.push(n+' ven');for(const [m,b] of T)if(n<m&&a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)o.push(n+' x '+m)}
      for(const e of document.querySelectorAll('.mt .coin'))if(e.offsetParent&&e.scrollWidth>e.clientWidth+1)o.push('odměna '+e.textContent);return o}'''
    A.context.close(); c=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,reduced_motion='reduce'); c.add_init_script("localStorage.setItem('odpal.intro','1')"); c.route('**/fonts.g*/**',lambda r:r.abort()); q=c.new_page(); q.goto(U,timeout=90000); q.wait_for_function(hotovo,timeout=90000)
    q.evaluate("()=>{window.requestAnimationFrame=()=>0;if(!%d)R.frame=R.thumb=()=>{};pf.coins=123456;for(const g in MIS)pf.mis[g].p[0]=1e6;savePf();document.querySelector('#sh button').hidden=false}"%bool(F)) # kreslit není potřeba, šetří minuty
    for nm,vw,vh in (('malý na šířku',640,360),('iPhone SE',667,375),('Android',740,360),('větší',844,390),('velký',932,430),('na výšku',390,844),('úzký',360,640),('tablet',768,1024),('tablet na šířku',1024,768)):
        q.set_viewport_size({'width':vw,'height':vh}); r=[]
        for l in (0,1,2):
            for t in ('home','play','mis','gear','top','set'):
                q.evaluate("([l,t])=>{setLang(l);setTab(t)}",[l,t]); q.wait_for_timeout(40); r+=[(l,t,x) for x in q.evaluate(FIT)]
                if F and l==2: q.evaluate("()=>{for(let i=0;i<3;i++)lobbyDraw(1/2)}"); q.screenshot(path=F+'%dx%d-%s.png'%(vw,vh,t))
        ok('rozložení '+nm,not r,r[:8])
    print('CHYBY',bad)
S.terminate()
""")
