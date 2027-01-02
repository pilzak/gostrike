# konec kola: výhru a coiny dostane jen ten, kdo kolo hrál; kdo přijde (nebo se vrátí) až do závěrečné tabulky, nedostane nic
from zaklad import kod
exec(kod(8321)+"""
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    A=page('Adam'); B=page('Bára'); P=[A]
    def run(n):
        for _ in range(n):
            for q in P: q.evaluate("()=>{G.paused=false;step(1/30);step(1/30)}")
            A.wait_for_timeout(45)
    pf="[pf.coins,pf.stat.w,pf.stat.m,G.phase,G.ready]"
    # týmová hra; Adam je hostitel a jeho tým vede
    A.evaluate("start(5)"); run(50); ok('Adam hraje',A.evaluate("G.ready&&G.host&&G.phase==='play'")); a0=A.evaluate(pf)
    A.evaluate("()=>{G.me.team=0;balance();for(const e of G.ents.values())e.k=e.team===0?20:1;G.ro=tnow()-PLAY_MS-500;G.rk=G.ro+':0'}"); run(8)
    a1=A.evaluate(pf); ok('kdo hrál, výhru má',a1[3]=='end' and a1[0]>=a0[0]+50 and a1[1]==a0[1]+1,(a0,a1))
    # Bára přijde až do tabulky
    b0=B.evaluate(pf); P=[A,B]; globals()['P']=P; B.evaluate("start(5)"); run(50); b1=B.evaluate(pf); ok('Bára přišla do tabulky',b1[3]=='end' and b1[4],b1); ok('kdo nehrál, nedostane nic',b1[:3]==b0[:3],(b0,b1))
    # Adam odejde a vrátí se do stejné tabulky
    A.evaluate("leave()"); P=[B]; globals()['P']=P; run(10); P=[A,B]; globals()['P']=P; A.evaluate("start(5)"); run(45); a2=A.evaluate(pf); ok('návrat do tabulky nepřidá druhou výhru',a2[3]=='end' and a2[:3]==a1[:3],(a1,a2))
    # další kolo už oba hrají normálně
    for q in P: q.evaluate("()=>{G.ro-=PAUSE_MS}")
    run(20); ok('nové kolo běží',all(q.evaluate("G.phase")=='play' for q in P)); b2=B.evaluate(pf)
    for q in P: q.evaluate("()=>{for(const e of G.ents.values())if(e.local)e.k=0;G.me.k=30}")
    B.evaluate("()=>{G.me.k=90}"); run(10); H=[q for q in P if q.evaluate("G.host")][0]; H.evaluate("()=>{const d=G.left+500;G.ro-=d;G.rk=G.ro+':'+Math.floor((tnow()-G.ro)/PERIOD)}"); run(12); b3=B.evaluate(pf); ok('v dalším kole Bára výhru dostane',b3[3]=='end' and b3[1]==b2[1]+1,(b2,b3))
    print('CHYBY',bad); b.close()
S.terminate()
""")
