# zbraně: každá vystřelí, nabije a zraní; munice ze země nic nerozbije; návrat do hry kliknutím nesebere ochranu
from zaklad import kod
exec(kod(8306)+"""
    A=page('Adam'); w=lambda t:A.wait_for_timeout(t); bad=[]; J=A.evaluate
    def ok(n,c,x=''):
        print('OK ' if c else 'CHYBA',n,x); c or bad.append(n)
    J("()=>{HoloNet.on={};start(0)}"); w(2600)
    J("()=>{for(let i=0;i<10;i++)step(1/60);G.paused=false;window.manageBots=()=>{};window.krok=(n,d=1/60)=>{for(let i=0;i<n;i++)step(d)};window.B=[...G.ents.values()].find(e=>e.bot);for(const e of [...G.ents.values()])if(e.bot&&e!==B)G.ents.delete(e.id);for(const k of ['botStep'])window[k]=()=>{};}")
    # střelba, zásobník, nabití a zásah u všech zbraní: hráč stojí proti nehybnému botovi
    r=J('''()=>{const out=[];for(let w=0;w<WPN.length;w++){const W=WPN[w],e=G.me;spawn(e);e.w=w;e.lo=[w,w,w,w];e.cool=0;B.alive=true;B.hp=1e6;B.ar=0;B.prot=0;B.vx=B.vz=0;
      const D=W.range?1.6:4;let a=0,i=0;for(;i<400;i++){a=rnd(6.283);const f=fwd(a,0);const s=World.map.spawns[i%World.map.spawns.length];e.x=s.x;e.y=s.y+.02;e.z=s.z;B.x=s.x+f[0]*D;B.y=s.y+.02;B.z=s.z+f[2]*D;if(!World.hit(B.x,B.y,B.z,1.8)&&World.los([e.x,e.y+1.6,e.z],[B.x,B.y+1.2,B.z]))break;}
      e.yaw=a;e.pitch=Math.atan2(-.5,D);e.vx=e.vz=0;const am=e.ammo[w],mg=e.mag[w],P=[e.x,e.y,e.z],Q=[B.x,B.y,B.z];let sh=0;keys.click=true;for(let q=0;q<120;q++){[e.x,e.y,e.z]=P;[B.x,B.y,B.z]=Q;e.vx=e.vy=e.vz=B.vx=B.vy=B.vz=0;e.hp=100;e.yaw=a;e.pitch=Math.atan2(-.5,D);step(1/60);}
      const hit=B.hp<1e6||1e6-B.hp>0,used=am===Infinity?1:am-e.ammo[w];if(W.mag){e.mag[w]=0;e.ammo[w]=W.amm;e.cool=0;krokN(Math.ceil((W.rel+.3)*60));}
      out.push([w,hit,used,W.mag?e.mag[w]===W.mag:true]);function krokN(n){for(let q=0;q<n;q++){e.hp=100;e.y=P[1];step(1/60)}}} keys.click=false;return out}''')
    ok('každá zbraň zraní',all(x[1] for x in r),[x[0] for x in r if not x[1]]); ok('každá ubere náboj',all(x[2]>0 for x in r),[x for x in r if not x[2]>0]); ok('každá se nabije',all(x[3] for x in r),[x[0] for x in r if not x[3]])
    # munice ze země
    r=J('''()=>{const e=G.me,out=[];spawn(e);const it=World.map.items.find(i=>i.type==='ammo');e.ammo[1]=5;it.off=0;e.x=it.x;e.y=it.y;e.z=it.z;touchItems(e);
      for(let w=0;w<WPN.length;w++)if(!(e.ammo[w]>0)||e.ammo[w]>WPN[w].amm)out.push(w);const mel=ARMS.melee.map(a=>a.w).filter(w=>{e.w=w;e.cool=0;e.shotAt=0;e.pend=null;keys.click=true;meStep(1/60);return !e.shotAt});const a1=e.ammo[1];e.ammo=WPN.map(q=>q.amm);it.off=0;touchItems(e);return [a1,out,mel,it.off===0]}''')
    ok('munice se přičte',r[0]==65,r); ok('po sebrání munice mají všechny zbraně platný počet',r[1]==[],r[1]); ok('po sebrání munice jde seknout zbraní nablízko',r[2]==[],r[2]); ok('s plnou zásobou munice zůstane ležet',r[3])
    # návrat do hry kliknutím
    r=J('''()=>{const e=G.me;e.lo=[1,7,3,15];e.w=1;kill(e,'me',FALL,false);e.respAt=now()-1;document.pointerLockElement;keys.fire=keys.click=true;keys.heavy=true;e.zoom=true;step(1/60);const a=e.alive;step(1/60);step(1/60);return [a,e.prot>now(),e.ammo[1],e.zoom]}''')
    ok('po návratu kliknutím zůstane ochrana i náboje',r==[True,True,120,False],r)
    # prohlížení zbraně nepřeruší nabíjení bota
    ok('nabití bota nepřeruší prohlížení zbraně',J("()=>{V.insp=now();const i=V.insp;B.w=20;B.rel=0;B.mag[20]=0;reload(B);return V.insp===i&&B.rel>0}"))
    # Tab držený při odchodu z okna
    ok('tabulka nezůstane viset',J("()=>{G.board=true;dispatchEvent(new Event('blur'));return !G.board}"))
    print('CHYBY',bad); b.close()
S.terminate()
""")
