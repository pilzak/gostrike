from zaklad import kod
exec(kod(8306)+"""
    A=page('Adam'); J=A.evaluate; w=lambda t:A.wait_for_timeout(t); bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    S0=J("JSON.stringify(pf.stat)"); c0=J("pf.coins"); T="JSON.stringify(pf.stat)"
    HRAJ="()=>{G.paused=false;for(let i=0;i<60;i++)step(1/30);G.act=now();for(let i=0;i<6;i++){const b=[...G.ents.values()].find(e=>e.bot);b.alive=true;b.prot=0;G.me.alive=true;kill(b,'me',G.me.w,true);step(1/30)}G.st.tm=100;notePend()}"
    J("start(10)"); w(2500); J(HRAJ); J("()=>{G.me.k=15;step(1/30);const b=[...G.ents.values()].find(e=>e.bot);b.alive=true;kill(b,'me',G.me.lo[3],false);step(1/30)}")
    ok('výhra AR: statistiky beze změny',J("G.phase")=='end' and J(T)==S0); c1=J("pf.coins"); ok('coiny ano',c1>c0,(c0,c1)); ok('mise ano',J("Object.values(pf.mis).some(m=>m.p.some(v=>v>0))"))
    J("leave()"); w(300); ok('odchod',J(T)==S0); J("start(10)"); w(2500); J(HRAJ); A.reload(); A.wait_for_function("typeof G!=='undefined'&&G.cam",timeout=60000); w(1500); ok('zavření uprostřed kola',J(T)==S0 and J("pf.coins")>c1,J("pf.coins"))
    J("window.requestAnimationFrame=()=>0"); J("start(0)"); w(2500); J(HRAJ); J("leave()"); ok('běžný režim se počítá dál',J("[pf.stat.m,pf.stat.k,pf.stat.hs]")==[1,6,6],J("[pf.stat.m,pf.stat.k,pf.stat.hs,pf.stat.t]")); print('CHYBY',bad); b.close()
S.terminate()
""")
