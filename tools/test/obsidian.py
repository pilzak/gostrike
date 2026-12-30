# Obsidian: nákup obou variant, nasazení, přepnutí, co vidí druhý hráč, chůze, skok, smrt, závěr kola
from zaklad import kod
exec(kod(8311)+"""
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    A=page('Adam'); B=page('Bára'); J=A.evaluate; w=A.wait_for_timeout; K="['crawler','crawlerf']"
    for q in (A,B): q.evaluate("()=>{for(const k of %s)Skin.get(k)}"%K); q.wait_for_function("%s.every(k=>Skin.get(k))"%K,timeout=90000)
    J("()=>{pf.coins=300000;savePf();window.LK=JSON.stringify([pf.look,pf.load])}")
    for k in ('crawler','crawlerf'): J("k=>holoAsk('buy',k)",k); w(700)
    ok('koupeno obojí, strženo jednou',J("[pf.coins,HoloNet.sold.join(),pf.own['holo.3'],pf.own['holo.4']]")==[20000,'crawler,crawlerf',1,1])
    J("start(4)"); B.evaluate("start(4)"); w(2500)
    def run(n):
        for _ in range(n):
            for q in (A,B): q.evaluate("()=>{G.paused=false;step(1/30);step(1/30)}")
            w(40)
    for k in ('crawler','crawlerf'):
        J("k=>holoAsk('equip',k)",k); w(600); run(12); ok('druhý hráč vidí '+k,B.evaluate("[...G.ents.values()].filter(e=>e.remote).map(e=>holoOf(e)?.k).join()")==k)
    r=J('''()=>{const S=[];for(const k of ['crawler','crawlerf']){const e=mkEnt('zz',{ground:true,own:false,w:10,prot:0,holo:HOLO[k]});for(let i=0;i<240;i++){G.t+=1/60;e.walk=i*.12;e.vx=i<60?0:Math.sin(i*.05)*6;e.vz=i<60?0:Math.cos(i*.05)*6;e.yaw=i*.04;e.ground=i<180;e.vy=i<180?0:4-(i-180)*.15;e.w=i%80<40?10:-1;e.fall=null;const sk=drawBody(e,G.t);for(let b=0;b<34;b++){const m=sk[b];if(!m||[...m].some(v=>!Number.isFinite(v)))S.push(k+' kost '+b)}}}Skin.list.length=0;return [...new Set(S)]}'''); ok('žádná kost neuteče',not r,r)
    ok('výbava zůstala',J("JSON.stringify([pf.look,pf.load])===LK"))
    J("()=>{G.me.k=20;const d=G.left;G.ro-=d+80;G.rk=G.ro+':0';netSend(true)}"); run(8); w(300)
    ok('závěrečná scéna oběma',J("Vitez.on?.k")=='crawlerf' and B.evaluate("Vitez.on?.k")=='crawlerf')
    J("()=>{for(let i=0;i<70;i++){R.frame&&0;Vitez.t+=.1}}"); J("()=>draw(1/30)"); ok('bez chyby grafiky',J("R.gl.getError()")==0)
    ok('masky záře',J("[SH.dynF.includes('clamp(col.a,0.,1.)*.8'),SH.chF.includes('dot(gEmi,vec3(.22))'),SKSH.f.includes('dot(E,vec3(.4))'),SH.skyF.includes('pow(s,500.)*.9')].join()")=='true,true,true,true') # textové náhrady v obraz.js musí sednout, jinak postavy zbělají
    J("()=>{leave();holoAsk('equip','')}"); w(700); ok('po sundání zase výstroj',J("myHolo()") is None)
    print('CHYBY',bad); b.close()
S.terminate()
""")
