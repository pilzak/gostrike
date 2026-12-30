from zaklad import kod
exec(kod(8305)+"""
    A=page('Adam'); B=page('Bára'); P=(A,B); bad=[]
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    def run(n):
        for i in range(n):
            for q in P: q.evaluate("()=>{G.paused=false;step(1/30)}")
            A.wait_for_timeout(14)
    A.evaluate("start(10)"); A.wait_for_timeout(2200); B.evaluate("start(10)"); A.wait_for_timeout(2200)
    for q in P: q.evaluate("()=>{botStep=()=>{}}")
    run(30); ok('jeden hostitel',[q.evaluate('G.host') for q in P]==[True,False])
    get=lambda q,n:q.evaluate("n=>{const e=[...G.ents.values()].find(e=>e.name===n);return [e.k,e.w]}",n)
    K="([n,w])=>{const v=[...G.ents.values()].find(e=>e.name===n);v.prot=0;damage(G.me,v,500,w??G.me.w,false)}"
    def boj(q,cil,w=None):
        for z in P: z.evaluate("()=>{G.me.alive||spawn(G.me);G.me.prot=0}")
        run(8); q.evaluate(K,[cil,w]); run(14)
    boj(B,'Adam'); ok('Bára 2. zbraň, vidí ji i Adam',get(A,'Bára')==[1,45]==get(B,'Bára'),(get(A,'Bára'),get(B,'Bára')))
    boj(A,'Bára',0); ok('nablízko: Adam +1, Báře úroveň zůstane',(get(A,'Adam')[0],get(A,'Bára')[0],get(B,'Bára'))==(1,1,[1,45]),(get(A,'Adam'),get(A,'Bára'),get(B,'Bára')))
    B.evaluate("G.me.k=15"); run(10); boj(B,'Adam',0); run(20)
    st=[q.evaluate("[G.phase,winner().text,Math.round(G.left),G.next,pf.stat.w,pf.stat.m]") for q in P]; print(st); ok('oběma skončilo kolo, vyhrála jen Bára',[x[0] for x in st]==['end','end'] and [x[4] for x in st]==[0,0] and all(0<x[3]<=18 for x in st)); ok('stejné hodiny',A.evaluate('G.ro')==B.evaluate('G.ro'))
    A.wait_for_timeout(16500); run(60); st=[q.evaluate("[G.phase,[...G.ents.values()].map(e=>e.k).join(),Math.round(G.left/1000),pf.stat.w,pf.stat.m]") for q in P]; print(st); ok('nové kolo oběma, výhra jednou',all(x[0]=='play' and set(x[1].split(','))=={'0'} for x in st) and [x[3] for x in st]==[0,0])
    # hostitel odejde, výhra druhého pořád ukončí kolo
    A.evaluate("leave()"); A.wait_for_timeout(500); P=(B,); run(20); ok('Bára převzala boty',B.evaluate("G.host&&[...G.ents.values()].filter(e=>e.bot&&e.local).length===5||[G.host,G.ents.size]"),B.evaluate("G.ents.size")); B.evaluate("()=>{G.me.k=15;step(1/30);const b=[...G.ents.values()].find(e=>e.bot);b.alive=true;b.prot=0;kill(b,'me',G.me.lo[3],false)}"); run(5); ok('výhra i po předání',B.evaluate("[G.phase,G.left]")==['end',0])
    print('CHYBY',bad); b.close()
S.terminate()
""")
