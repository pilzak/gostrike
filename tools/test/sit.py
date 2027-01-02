# hodiny, hra na pozadí a restart serveru uprostřed zápasu
from zaklad import kod
exec(kod(8307)+"""
    bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    A=page('Adam'); w=lambda t:A.wait_for_timeout(t)
    # Bára má v počítači hodiny o tři minuty pozadu: dřív by po připojení převzala kolo a všem ho začala znovu
    on=b.new_context
    def ctx(**k):
        c=on(**k); c.add_init_script("{const D=Date.now,o=-180000;Date.now=()=>D.call(Date)+o}"); return c
    class W: pass
    import types
    old=b
    b2=types.SimpleNamespace(new_context=ctx); globals()['b']=b2; B=page('Bára'); globals()['b']=old
    P=[A,B]
    def run(n):
        for _ in range(n):
            for q in P: q.evaluate("()=>{G.paused=false;step(1/30);step(1/30)}")
            w(45)
    A.evaluate("start(4)"); w(2500); run(10); A.evaluate("()=>{G.ro-=200000;G.rk=G.ro+':0'}"); run(5)
    # a klikne na Hrát dřív, než se hodiny se serverem srovnají přesně (chybí jim 8 s)
    B.evaluate("()=>{const o=window.SrvOff;window.SrvOff=o-8000;start(4);window.SrvOff=o}"); w(2500); run(25)
    st="[G.host,G.ro,Math.round(G.left/1000),G.phase]"; X,Y=A.evaluate(st),B.evaluate(st); ok('špatné hodiny: stejné kolo, hostitel zůstal',X[0] and not Y[0] and abs(X[1]-Y[1])<5 and abs(X[2]-Y[2])<=4,(X,Y))
    # Adam minimalizuje hru, bot mezitím nasbírá skóre
    A.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>window.HID,configurable:true});HID=true;document.dispatchEvent(new Event('visibilitychange'))}"); P=[B]; globals()['P']=P; run(20); ok('hostitelem je Bára',B.evaluate("G.host"))
    B.evaluate("()=>{G.ents.get('b0').k=17}"); run(30); A.evaluate("()=>{HID=false;document.dispatchEvent(new Event('visibilitychange'))}"); P=[A,B]; globals()['P']=P; run(30)
    ok('po návratu zůstalo skóre bota',A.evaluate("G.ents.get('b0').k")>=17 and B.evaluate("G.ents.get('b0').k")>=17 and B.evaluate("G.host") and not A.evaluate("G.host"),(A.evaluate("[G.host,G.ents.get('b0').k]"),B.evaluate("[G.host,G.ents.get('b0').k]")))
    # aktualizace serveru uprostřed zápasu
    ro=B.evaluate("G.ro"); S.terminate(); ok('server skončil sám',S.wait(8)==0); w(400); run(6); ok('hráč ví, že spojení vypadlo',A.evaluate("$('chat').textContent.includes(tr('net.lost'))")); time.sleep(1)
    S=srv()
    for _ in range(40):
        run(6)
        if A.evaluate("netOn()") and B.evaluate("netOn()"): break
    run(40); ok('po restartu se zase vidí',all(q.evaluate("[...G.ents.values()].filter(e=>e.remote).length")==1 for q in P)); ok('kolo běží dál',abs(A.evaluate("G.ro")-ro)<5 and [A.evaluate("G.host"),B.evaluate("G.host")].count(True)==1,A.evaluate("$('chat').textContent"))
    # hráč spustí zápas přesně při výpadku
    A.evaluate("leave()"); w(300); S.terminate(); S.wait(8); w(300); A.evaluate("start(4)"); w(1500); S=srv(); w(9000)
    for _ in range(40):
        run(6)
        if A.evaluate("G.ready&&netOn()") and B.evaluate("netOn()"): break
    run(40); ok('vstup při výpadku: potkají se',all(q.evaluate("[...G.ents.values()].filter(e=>e.remote).length")==1 for q in P),A.evaluate("[Net.chan?.name,Net.chan?.peers().length]"))
    print('CHYBY',bad); b.close()
S.terminate()
""")
