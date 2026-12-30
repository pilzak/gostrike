from zaklad import kod
exec(kod(8309)+"""
    A=page('Adam'); J=A.evaluate
    for m in ['strechy','chram','portal','zona','divadlo']: print(m,J('''m=>{loadMap(m);const V=World.nav,N=V.N,reach=f=>{const s=new Uint8Array(N.length),Q=[f];s[f]=1;for(let i=0;i<Q.length;i++)for(const b of N[Q[i]].e)if(!s[b]){s[b]=1;Q.push(b)}return s};const key=[...World.map.spawns.map(s=>['spawn',s]),...World.map.items.map(s=>[s.type,s])].map(([n,s])=>[n+' '+[s.x,s.y,s.z],V.near(s.x,s.y,s.z)]);const bad=[];for(const [n,f] of key){const r=reach(f);for(const [k,t] of key)if(!r[t])bad.push(n+' -> '+k)}
      const g=new Set(V.go),s0=key[0][1];let trap=0,ex=[];const step=Math.max(1,V.go.length/300|0);for(let i=0;i<V.go.length;i+=step){if(!reach(V.go[i])[s0]){trap++;const q=N[V.go[i]];ex.push([q.x,+q.y.toFixed(1),q.z]+'')}}return JSON.stringify({uzlu:N.length,dosazitelne:V.go.length,nedojde:bad.length,priklad:bad.slice(0,6),pasti:trap,ex:ex.slice(0,12)})}''',m))
    b.close()
S.terminate()
""")
