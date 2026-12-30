# projde každé spojení v síti cest skutečným pohybem postavy; vypíše místa, kde se zasekne
from zaklad import kod
exec(kod(8310)+"""
    A=page('Adam'); J=A.evaluate
    for m in ['strechy','chram','portal','zona','divadlo']: print(m,J('''async m=>{loadMap(m);const G0=World.map.gates;World.map.gates=null;const pads=World.map.pads;World.map.pads=[];const V=World.nav,N=V.N,bad={},ex={};let n=0,g=new Set(V.go);
      for(const i of V.go){const A=N[i];if(A.pad)continue;if(i%400===0)await 0;for(const j of A.e){const B=N[j];if(B.pad)continue;const dy=B.y-A.y,typ=dy>.56?'skok':dy<-.56?'seskok':'chuze';n++;const e=mkEnt('t',{x:A.x,y:A.y+.01,z:A.z,ground:true});let ok=false,mn=9;for(let k=0;k<90;k++){const dx=B.x-e.x,dz=B.z-e.z,d=Math.hypot(dx,dz);mn=Math.min(mn,d);if(d<.55&&Math.abs(e.y-B.y)<1.2){ok=true;break}let wx=dx/d,wz=dz/d;if(!e.ground&&d<1.2){wx*=d/1.2;wz*=d/1.2}if(e.ground&&B.y<e.y-.6&&d<.45){const b=World.hit(e.x,e.y-.12,e.z,.06),px=b?e.x-clamp(e.x,b.min[0],b.max[0]):0,pz=b?e.z-clamp(e.z,b.min[2],b.max[2]):0,q=Math.hypot(px,pz);if(q>.01){wx=px/q;wz=pz/q}}moveBody(e,1/60,wx,wz,e.ground&&dy>.56&&d<1.6)}
        if(!ok){bad[typ]=(bad[typ]||0)+1;(ex[typ]||=[]).push([A.x,+A.y.toFixed(1),A.z]+' > '+[B.x,+B.y.toFixed(1),B.z])}}}
      World.map.gates=G0;World.map.pads=pads;for(const k in ex)ex[k]=ex[k].filter((_,i,a)=>i%Math.ceil(a.length/14)===0);return JSON.stringify({n,bad,ex})}''',m),flush=True)
    b.close()
S.terminate()
""")
