# zrychlený průběh celých zápasů na všech stálých serverech: chyby, neplatná čísla, zaseknutí a pády botů
import sys
from zaklad import kod
exec(kod(8308)+"""
    A=page('Adam'); J=A.evaluate
    J('''()=>{const P=performance.now.bind(performance),D=Date.now.bind(Date);window.VT=0;performance.now=()=>P()+VT;Date.now=()=>D()+VT;Snd.play=()=>{};window.ERR={};Object.defineProperty(window,'SrvOff',{get:()=>0,set(){}})}''')
    for sv in [int(x) for x in os.environ.get("SRV","14,15,16,4,5,10,6,7,11,0,1,12,2,3,13").split(",")]:
        J("s=>start(s)",sv); A.wait_for_timeout(2300)
        r=J('''async sv=>{const o={padu:0,nan:0,kol:0,zasek:0,zbr:{},max:0};const od=onDeathC=>0;let last=new Map(),still=new Map(),pk=null,t0=Date.now();const K=kill;
          const AF=addFeed;addFeed=(k,v,w,h,self)=>{if(w===FALL){o.padu++;const q=v.zem||[];(o.odkud||=[]).push(q.join(' '))}return AF(k,v,w,h,self)};for(let f=0;f<30*640;f++){VT+=33.3;G.paused=false;G.act=now();
            try{step(.0333)}catch(e){const k=e.message+' '+(e.stack||'').split('\\\\n')[1];ERR[k]=(ERR[k]||0)+1}
            for(const e of G.ents.values())if(e.bot&&e.alive&&e.ground){const A=e.ai,n=A.path&&World.nav.N[A.path[A.pi]];e.zem=[[e.x,e.y,e.z].map(v=>+v.toFixed(1))+'','v'+Math.hypot(e.vx,e.vz).toFixed(1),A.vis?'vidi':'',A.stuck>.5?'zas':'',n?'cil '+[n.x,+n.y.toFixed(1),n.z]:'-',e.vy>1?'hop':'']}if(G.phase!==pk){pk=G.phase;if(pk==='end'){o.kol++;o.top=ranks().map(e=>e.k+'/'+e.d)}}
            if(f%30===0)for(const e of G.ents.values()){if(![e.x,e.y,e.z,e.vx,e.vy,e.vz,e.yaw,e.pitch,e.hp].every(Number.isFinite))o.nan++;if(!e.bot||!e.alive||G.phase==='end'){still.delete(e.id);continue}const l=last.get(e.id);if(l&&Math.hypot(l[0]-e.x,l[2]-e.z)<.4){const n=(still.get(e.id)||0)+1;still.set(e.id,n);if(n===8){o.zasek++;(o.kde||=[]).push([e.x,e.y,e.z].map(v=>+v.toFixed(1))+'')}}else still.set(e.id,0);last.set(e.id,[e.x,e.y,e.z])}
            if(f%600===0){o.max=Math.max(o.max,G.fx.length+G.proj.length+G.tracers.length);await new Promise(r=>setTimeout(r,0));draw(.03)}
          }
          o.pady=[...document.querySelectorAll('#feed p')].length;o.sk=srvOf(sv).map+'/'+srvOf(sv).mode;o.ms=0;const S=o;addFeed=AF;leave();return S}''',sv)
        print(sv,json.dumps(r,ensure_ascii=False)[:700],J("R.gl.getError()"),flush=True)
    print('VYJIMKY',J("ERR")); b.close()
S.terminate()
""")
