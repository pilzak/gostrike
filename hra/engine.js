// GOSTRIKE – vlastní malý WebGL2 engine: matice, geometrie, stíny, částice, zvuk.
'use strict';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

// ---------- matice (po sloupcích) ----------
const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(fovY, asp, n, f) {
    const t = 1 / Math.tan(fovY / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  ortho(l, r, b, t, n, f) {
    const o = M4.id(); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); return o;
  },
  // T * Ry * Rx * Rz * S
  trs(x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const cx = Math.cos(rx), snx = Math.sin(rx), cy = Math.cos(ry), sny = Math.sin(ry), cz = Math.cos(rz), snz = Math.sin(rz);
    return new Float32Array([
      (cy * cz + sny * snx * snz) * sx, cx * snz * sx, (-sny * cz + cy * snx * snz) * sx, 0,
      (-cy * snz + sny * snx * cz) * sy, cx * cz * sy, (sny * snz + cy * snx * cz) * sy, 0,
      sny * cx * sz, -snx * sz, cy * cx * sz, 0,
      x, y, z, 1]);
  },
  // inverze čisté rotace a posunu
  rigidInv(m) {
    const o = M4.id();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = m[j * 4 + i];
    for (let j = 0; j < 3; j++) o[12 + j] = -(o[j] * m[12] + o[4 + j] * m[13] + o[8 + j] * m[14]);
    return o;
  },
  look(ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz, l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return M4.rigidInv(new Float32Array([xx, 0, xz, 0, yx, yy, yz, 0, zx, zy, zz, 0, ex, ey, ez, 1]));
  },
  point(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
};

// ---------- shadery ----------
const LIGHT_GLSL = `
uniform vec3 uSun,uSunCol,uSkyA,uGroundA,uFog,uEye;uniform mat4 uShadow;uniform float uFogD,uSh;
uniform highp sampler2DShadow uDepth;uniform vec4 uPL[4];uniform vec3 uPC[4];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float shadow(vec3 w,vec3 n){
  if(uSh<.5)return 1.;
  vec4 s=uShadow*vec4(w+n*.07,1.);vec3 c=s.xyz*.5+.5;
  if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.;
  float r=0.,e=.75/2048.;c.z-=.0006;
  r+=texture(uDepth,c+vec3(-e,-e,0));r+=texture(uDepth,c+vec3(e,-e,0));r+=texture(uDepth,c+vec3(-e,e,0));r+=texture(uDepth,c+vec3(e,e,0));
  return r*.25;}
vec3 gEmi=vec3(0);
vec3 shade(vec3 alb,vec3 n,vec3 w,float ao,float em,float gloss){
  alb=pow(alb,vec3(2.2));
  float d=max(dot(n,uSun),0.);if(d>0.)d*=shadow(w,n);
  vec3 L=uSunCol*d+mix(uGroundA,uSkyA,n.y*.5+.5)*ao;
  vec3 v=normalize(uEye-w);
  float sp=pow(max(dot(n,normalize(v+uSun)),0.),40.)*gloss*d;
  for(int i=0;i<4;i++){vec3 q=uPL[i].xyz-w;float r=uPL[i].w;float k=max(0.,1.-dot(q,q)/(r*r+.001));L+=uPC[i]*k*k*(.35+.65*max(dot(n,normalize(q)),0.));}
  vec3 c=alb*L+uSunCol*sp;c=mix(c,alb*3.2,em)+gEmi;
  float f=1.-exp(-pow(length(uEye-w)*uFogD,1.6));
  c=mix(c,uFog,f);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const SH = {
  staticV: `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in float m;
uniform mat4 uVP;out vec3 w,vn_;out vec4 col;flat out float mat;
void main(){w=p;vn_=n;col=c;mat=m;gl_Position=uVP*vec4(p,1.);}`,
  staticF: `#version 300 es
precision highp float;in vec3 w,vn_;in vec4 col;flat in float mat;out vec4 o;uniform float uT;${LIGHT_GLSL}
void main(){
  vec3 n=vn_;vec2 u=abs(n.y)>.5?w.xz:abs(n.x)>.5?w.zy:w.xy;vec3 a=col.rgb;float em=0.,gl=0.;int m=int(mat+.5);
  float dist=length(uEye-w),fine=clamp(1.3-dist/45.,0.,1.);
  float big=vn(u*.35)*.6+vn(u*1.3)*.4;a*=.9+.2*big;
  if(m==1){vec2 g=u/vec2(2.,2.);vec2 f=abs(fract(g)-.5);float s=smoothstep(.485,.495,max(f.x,f.y));a*=1.-.3*s*fine;a*=.95+.1*hash(floor(g));
    vec2 b=abs(fract(g)-.5)-.43;a*=1.-.22*fine*smoothstep(.022,.012,length(b));}
  else if(m==2){vec2 g=u/vec2(1.6,.8);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float e=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));a*=.9+.2*hash(floor(g)+3.);a*=mix(1.,.66,(1.-smoothstep(.02,.055,e))*fine);a*=.95+.1*vn(u*7.);}
  else if(m==3){float s=abs(fract(u.x*2.)-.5);a*=.86+.28*smoothstep(.1,.4,s);gl=.5;}
  else if(m==4){vec2 g=vec2(u.x/.5,u.y/3.);float r=hash(vec2(floor(g.x),2.));a*=.86+.28*r;a*=1.-.35*fine*smoothstep(.46,.49,abs(fract(g.x)-.5));a*=.92+.16*vn(vec2(u.x*14.,u.y*1.2));}
  else if(m==5){a*=.84+.3*vn(u*2.4)*.6+.12*vn(u*11.);}
  else if(m==6){em=.75;}
  else if(m==7){vec2 g=u/vec2(2.2,3.);vec2 f=fract(g);float win=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8)*step(abs(n.y),.5);a=mix(a,mix(vec3(.17,.3,.38),vec3(.75,.85,.86),hash(floor(g))*.8),win);gl=win*.6;}
  else if(m==8){float s=step(.5,fract((u.x+u.y)*.9));a=mix(vec3(.13,.12,.13),a,s);}
  o=vec4(shade(a,n,w,col.a,em,gl),1.);}`,
  dynV: `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=4)in mat4 M;layout(location=8)in vec4 c;
uniform mat4 uVP;out vec3 w,vn_;out vec4 col;
void main(){vec4 q=M*vec4(p,1.);w=q.xyz;mat3 R=mat3(M);vn_=R*(n/vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2])));col=c;gl_Position=uVP*q;}`,
  dynF: `#version 300 es
precision highp float;in vec3 w,vn_;in vec4 col;out vec4 o;${LIGHT_GLSL}
void main(){vec3 n=normalize(vn_);float r=pow(1.-max(dot(n,normalize(uEye-w)),0.),3.);
o=vec4(shade(col.rgb,n,w,.85+.5*r,col.a,.5),1.);}`,
  // postavy a zbraně: barva a povrch ve vrcholech, látka a maskáč se dopočítají tady
  chV: `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 a;layout(location=3)in vec3 b;layout(location=4)in mat4 M;layout(location=8)in vec4 c;
uniform mat4 uVP;uniform vec3 uEye;out vec3 w,vn_,lp,we;out vec4 base;out vec3 inf;flat out float fs;flat out vec3 emi;flat out float fxv;
void main(){fxv=floor(c.a/10.+.001);vec4 q=M*vec4(p,1.);w=q.xyz;we=w-uEye;lp=p;mat3 R=mat3(M);vn_=R*(n/vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2])));base=vec4(a.rgb+c.rgb*a.w+c.rgb*.58*b.x,c.a-10.*fxv);inf=b;fs=b.y;emi=vec3(0);if(b.y>9.5&&b.y<19.5){base.rgb=a.rgb;float k=b.x;emi=vec3(floor(k/65536.),mod(floor(k/256.),256.),mod(k,256.))/255.;inf.x=0.;}gl_Position=uVP*q;}`,
  chF: `#version 300 es
precision highp float;in vec3 w,vn_,lp,we;in vec4 base;in vec3 inf;flat in float fs;flat in vec3 emi;flat in float fxv;uniform float uT;out vec4 o;${LIGHT_GLSL}
float h3(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
// vzor, který je menší než bod obrazovky, se plynule změní na svůj průměr; jinak by při pohybu zrnil a poskakoval
float PX;float nf(vec3 p,float f){float k=smoothstep(.28,1.,PX*f);return k>=1.?.5:mix(n3(p),.5,k);}
void main(){
  vec3 n=normalize(vn_),v=normalize(uEye-w),a=base.rgb;float d=length(uEye-w),nr=clamp(1.4-d/4.5,0.,1.),g=.04,em=base.a,h=0.,ao=inf.z;int s=int(fs+.5);vec3 q=lp+7.;PX=max(length(dFdx(lp)),length(dFdy(lp)));float UF=20.,NV=smoothstep(.18,.9,length(dFdx(n))+length(dFdy(n))),W=PX*22.;
  if(s>=20){ // povrchy nové kolekce výstroje
    float k=nf(q*vec3(26.,40.,26.),40.),f1=1.-smoothstep(.12,.3,PX*240.);vec3 r=reflect(-v,n);
    if(s==20){float t=sin((q.x+q.y+q.z)*900.)*f1;a*=.72+.34*nf(q*vec3(60.,14.,60.),60.)+.10*t;a=mix(a,a*1.25+.10,smoothstep(.52,.8,nf(q*vec3(9.,6.,9.),9.))*.6);h=k*.003+t*.00005*nr;}
    else if(s==21){float R=length(vec2(q.x-7.,(q.y-floor(q.y*2.2+.5)/2.2)*1.1))*11.+atan(q.y-7.,q.x-7.)*.0+nf(q*11.,11.)*2.6;vec3 c=.60+.40*cos(6.283*(R*.30+vec3(0.,.40,.62)));c=mix(c,vec3(.96,.93,.84),smoothstep(.62,.96,abs(sin(R*1.9)))*.6);a=mix(c,c*c,.45)*(.60+.3*nf(q*9.,9.));h=k*.0042;}
    else if(s==22){vec3 u=q*vec3(82.,82.,82.);vec2 gq=vec2(atan(lp.z,lp.x)*7.+lp.x*18.,lp.y*82.);gq.x+=.5*mod(floor(gq.y),2.);vec2 c=fract(gq)-.5;float d2=length(c),e=smoothstep(.16,.26,d2)*(1.-smoothstep(.40,.50,d2)),z=1.-smoothstep(.25,.8,PX*82.);a*=mix(.62,.25+1.15*e,z)*(.7+.6*smoothstep(-.3,.8,r.y));h=e*.0011*z*nr;g=0.;}
    else if(s==23){float w1=nf(q*vec3(10.,4.,10.),10.),z=.5+.5*sin((q.x+q.z)*95.+w1*22.+q.y*7.);a*=.62+.36*z+.16*nf(q*vec3(150.,12.,150.),150.);h=z*.0004*nr;}
    else if(s==24){vec3 u=q*vec3(1.,1.,1.);float x=(abs(n.x)>.7?q.z:q.x)*26.,y=q.y*26.;x+=.5*mod(floor(y),2.);vec2 c=fract(vec2(x,y))-.5;float d2=length(c),an=atan(c.y,c.x),pe=smoothstep(.06,-.02,d2-.24-.12*cos(an*4.))-smoothstep(.04,-.02,d2-.10),z=1.-smoothstep(.2,.6,PX*26.);a*=.66+.3*k;vec3 go=vec3(.80,.56,.18)*(.55+.9*smoothstep(-.2,.8,r.y));a=mix(a,go,clamp(pe,0.,1.)*z*.9+(1.-z)*.22);g=.35;h=clamp(pe,0.,1.)*.0007*nr*z;}
    else if(s==25){float x=(abs(n.x)>.7?q.z:q.x)*210.,z=1.-smoothstep(.25,.7,PX*33.);a*=.62+.22*k+.34*mix(.5,.5+.5*sin(x),z);h=(.5+.5*sin(x))*.0008*z*nr+k*.002;}
    else if(s==26){float t=nf(q*17.,17.)*.6+nf(q*55.,55.)*.4,m1=smoothstep(.46,.62,t);vec3 ru=mix(vec3(.30,.13,.055),vec3(.52,.25,.09),nf(q*90.,90.));a*=.70+.5*smoothstep(-.35,.8,r.y)*(1.-m1);a=mix(a,ru,m1*.78);h=m1*.0008+nf(q*140.,140.)*.0005*nr;g=mix(.8,.05,m1);}
    else if(s==27){float y=r.y,st=smoothstep(.42,.52,y)*(1.-smoothstep(.72,.82,y))*(.6+.4*sin(atan(r.z,r.x)*3.));a*=.80+.22*smoothstep(-.6,.6,n.y);a+=vec3(.34)*st*(1.-NV*.7);g=1.15;}
    else if(s==28){float x=(abs(n.x)>.7?q.z:q.x)*17.,y=q.y*17.;x+=.5*mod(floor(y),2.);vec2 id=floor(vec2(x,y)),c=fract(vec2(x,y))-.5;float rr=h3(vec3(id,3.)),an=atan(c.y,c.x)+rr*6.,d2=length(c),pe=smoothstep(.02,-.02,d2-.27-.09*cos(an*5.)),z=1.-smoothstep(.3,.9,PX*17.);vec3 fc=rr<.33?vec3(.92,.20,.36):rr<.66?vec3(.96,.58,.10):vec3(.20,.50,.82);a*=.7+.28*nf(q*9.,9.);a=mix(a,fc,pe*z*.95);a=mix(a,vec3(1.,.86,.30),smoothstep(.09,.07,d2)*z);h=k*.0032;}
    else if(s==29){float t=nf(q*vec3(20.,20.,20.),20.),c=abs(nf(q*46.,46.)-.5);a*=.68+.46*t;a=mix(a,a*1.45+.03,smoothstep(.62,.85,t)*.55);a*=1.-.10*(1.-smoothstep(.0,.05,c))*nr;h=(k*.7+nf(q*170.,170.)*.3)*.0011*(.3+.7*nr);g=.22;}
    else if(s==30){float x=(abs(n.x)>.7?q.z:q.x)*30.,y=q.y*30.,z=1.-smoothstep(.3,.9,PX*30.);float A=step(.5,fract(x)),B_=step(.5,fract(y)),t=(A+B_)*.5,l=step(.92,fract(x+.3))+step(.92,fract(y+.3));a*=.72+.24*nf(q*9.,9.);a=mix(a,a*mix(1.25,.42,mix(.5,t,z)),.85);a=mix(a,vec3(.9,.85,.7),clamp(l,0.,1.)*.45*z);h=k*.003;}
    else if(s==31){float t=nf(q*vec3(150.,40.,150.),150.),u2=nf(q*vec3(38.,20.,38.),38.);a*=.55+.6*t*.7+.35*u2;a+=a*.5*pow(1.-max(dot(n,v),0.),2.);h=t*.0030+u2*.004;}
    else if(s==32){float A=sin(q.x*520.+q.z*520.),B_=sin(q.y*520.),z=1.-smoothstep(.2,.6,PX*83.);a*=.70+.30*nf(q*13.,13.)+.13*max(A,B_)*z;a=mix(a,a*.55,smoothstep(.62,.82,nf(q*6.5+3.,6.5))*.5);h=k*.0038+(A*B_)*.00018*z*nr;}
    else if(s==33){float x=(abs(n.x)>.7?q.z:q.x);a*=.80+.18*nf(q*8.,8.)+.05*sin(x*420.)*(1.-smoothstep(.2,.6,PX*67.));a*=1.-.2*smoothstep(.6,.9,nf(q*vec3(4.,40.,4.),40.));h=sin(x*420.)*.00012*nr;}
  }
  else if(s==1||s==2){
    if(s==2){float k=nf(q*vec3(17.,24.,17.),24.)*.62+nf(q*vec3(43.,52.,43.),52.)*.38;vec3 c=a;a=mix(c*.95,c*.52,smoothstep(.5-W,.54+W,k));a=mix(a,min(c*1.5+.04,vec3(1.)),smoothstep(.55-W*.5,.59+W,nf(q.zxy*vec3(21.,26.,21.)+9.,26.)*.65+k*.2+.1));}
    a*=.66+.26*nf(q*9.,9.);h=(nf(q*vec3(26.,48.,26.),48.)+.5*nf(q*vec3(70.,95.,70.),95.))*.0045+(sin(q.x*1500.)*sin(q.y*1500.)+sin(q.z*1500.)*sin(q.y*1500.))*.00006*nr*(1.-smoothstep(.12,.3,PX*240.));}
  else if(s==3){a*=.85+.3*nf(q*14.,14.);h=nf(q*260.,260.)*.0005*nr;g=.13;}
  else if(s==4){float k=nf(q*vec3(30.,30.,9.),30.),z=nf(q*vec3(160.,160.,14.),160.);a*=.8+.3*k;a=mix(a,a*1.5+.05,smoothstep(.72,.86,z*.7+k*.35)*.45);vec3 r=reflect(-v,n);a*=.72+.65*smoothstep(-.35,.8,r.y);h=nf(q*90.,90.)*.0003*nr;g=.95;}
  else if(s==5){a*=.93+.14*nf(q*38.,38.);h=nf(q*420.,420.)*.00022*nr;g=.14;float b=step(.045,lp.y)*step(lp.z,-.005)*smoothstep(.135,.115,lp.y);a=mix(a,vec3(.42,.35,.31),b*.3*(.6+.6*nf(q*700.,700.)));a+=vec3(.05,.012,.0)*pow(1.-max(dot(n,v),0.),2.);}
  else if(s==6){em=max(em,.95);}
  else if(s==7){float k=nf(q*vec3(210.,26.,120.),210.);a*=.6+.75*k;h=k*.0022;g=.3;}
  else if(s==8){ // broušený krystal: světlo zevnitř, jiskry, lom podle plošek
    float f=pow(1.-abs(dot(n,v)),1.6),k=nf(q*vec3(60.,90.,60.),90.),t=nf(q*24.+n*3.,24.);a=mix(a*.55,min(a*1.25+.12,vec3(1.)),t*.6+k*.3);a+=vec3(.55)*smoothstep(.8,.97,nf(q*150.+v*4.,150.))*nr;ao=1.;em=clamp(.16+.34*(1.-f)*t+base.a*.55,0.,.95);g=1.7;}
  else if(s==9){ // kovaný a rytý kov
    float k=nf(q*vec3(26.,26.,26.),26.),z=nf(q*120.,120.);vec3 u=q*vec3(46.,46.,46.);u+=1.4*vec3(nf(u*.45,UF),nf(u.yzx*.45,UF),nf(u.zxy*.45,UF));
    float l=abs(sin(u.x*1.1+u.y*1.6)*.5+sin(u.z*1.7-u.y*1.1)*.5),e=(1.-smoothstep(.02,.16,l))*nr*(1.-smoothstep(.2,.7,PX*46.));
    a*=.74+.34*k;a*=1.-.16*e;a=mix(a,a*1.45+.05,smoothstep(.7,.85,z*.55+k*.5)*.5);vec3 r=reflect(-v,n);a*=.74+.62*smoothstep(-.35,.8,r.y);h=z*.0003*nr;g=.8;}
  else if(s==14){ // krev: tmavá, mokrá, odráží oblohu
    float k=nf(vec3(w.x*7.,w.y*7.,w.z*7.),7.);a*=.72+.5*k;n=normalize(n+(vec3(nf(w*19.,19.),.5,nf(w*19.+5.,19.))-.5)*.16);float y=reflect(-v,n).y,f=.02+.28*pow(1.-max(dot(n,v),0.),4.);gEmi+=mix(uFog*.3,uSkyA*.45,smoothstep(0.,.7,y))*f;g=.16;}
  else if(s==13){float f=pow(.5+.5*sin(lp.z*26.+lp.y*14.+uT*3.2),6.);a=mix(a*.8,mix(a,vec3(1.),.62),f);em=max(em,.95);} // energie proudící kanálky
  else if(s==12||s==15){ float sm=s==15?0.:1.;// zrcadlový kov; 15 = hladké logo v úvodní animaci, jas řídí base.a (zlato, stříbro): odráží oblohu a zem mapy, světla, slunce a pruhy studiových světel
    n=normalize(n+(vec3(nf(q*70.,70.),nf(q*70.+31.,70.),nf(q*70.+57.,70.))-.5)*.016*nr*sm);vec3 r=reflect(-v,n);r=normalize(r+(s==15?vec3(lp.x*.05,lp.y*.55-.42,0.):vec3(lp.z*.5,lp.z*.55+lp.y*1.6-.1,0.)));float y=r.y,z=atan(r.z,r.x),f=pow(1.-max(dot(n,v),0.),4.);
    vec3 sky=mix(vec3(.42)+uFog*1.1,vec3(.10)+uSkyA*.42,smoothstep(.05,.85,y)),gr=mix(vec3(.19)+uGroundA*.18,vec3(.05)+uGroundA*.25,smoothstep(0.,-.75,y)),e=mix(gr,sky,smoothstep(-.03,.05,y));
    e*=.82+.36*n3(r*2.6+4.);e+=1.05*smoothstep(.30,.36,y)*(1.-smoothstep(.50,.57,y))*smoothstep(-.25,.35,sin(z*3.+.8));e+=.5*smoothstep(-.42,-.36,y)*(1.-smoothstep(-.26,-.2,y))*smoothstep(.1,.5,sin(z*2.+2.));
    e+=uSunCol*(pow(max(dot(r,uSun),0.),240.)*3.5+pow(max(dot(r,uSun),0.),22.)*.35);for(int i=0;i<4;i++){vec3 L=uPL[i].xyz-w;float D=length(L);e+=uPC[i]*pow(max(dot(r,L/max(D,.01)),0.),48.)*2.2/(1.+D*D*.06);}
    e=mix(e,vec3(.40)+uFog*.22,NV*.7);float sw=pow(.5+.5*sin((lp.z*1.0+lp.y*.8)*7.-uT*.9),34.);e+=sw*.55*smoothstep(-.5,.6,y);
    a=mix(a*e*1.12,e*mix(a,vec3(1.),.6),f*.65)+a*vec3(1.1)*smoothstep(1.05,1.9,e.g)*.5;a+=(.6+a)*smoothstep(.90,.985,nf(q*95.+r*7.,95.))*.55*nr*(1.-NV)*sm;if(s==15)a=a*(.62+base.a*.75)+base.rgb*base.a*(.20+.20*smoothstep(-.2,.9,r.y));a=min(a,vec3(1.7));em=.86;ao=mix(1.,ao,.8);g=.5;}
  else if(s>=10){ // materiál z GLB: barva, kovovost, drsnost a záře ze souboru
    float me=clamp((inf.y-10.)/.9,0.,1.),ro=inf.z;ao=1.;em=0.;vec3 r=reflect(-v,n);float sky=smoothstep(-.35,.8,r.y);a*=mix(1.,.78+.6*sky*(1.25-ro),me);g=mix(.9,.06,ro)*mix(.6,1.3,me);gEmi=pow(emi,vec3(2.2))*(.55+1.3*base.a);}
  if((s==4||s==9)&&min(base.r,min(base.g,base.b))>.76){ // leštěné stříbro: tmavá zem, jasný obzor a pruhy světel
    vec3 r=reflect(-v,n);float m=.5+.5*r.y+.03*(nf(q*40.,40.)-.5),z=atan(r.z,r.x),l=s==9?clamp(a.g/base.g,.55,1.1):1.;float c=mix(mix(.55,.17,smoothstep(.05,.49,m)),mix(1.3,.42,smoothstep(.5,.95,m)),smoothstep(.465,.535,m));
    c+=.75*smoothstep(.62,.66,m)*(1.-smoothstep(.7,.76,m))*(.5+.5*sin(z*3.+1.));c+=.5*pow(1.-max(dot(n,v),0.),4.);c=mix(c,.72,NV*.7);a=vec3(.86,.9,.97)*sqrt(clamp(c,0.,1.6))*.86*l;g=1.6;}
  if(fxv>.5){ // světelné animace: 1 zlatý proud, 2 oheň, 3 blesky, 4 duha, 5 mráz, 6 temnota, 7 fialový dým
    float mk=s==9||s==4||s==22?1.:s==8?.5:s==3?.45:s==7?.2:s==1||s==2?.4:0.,E=0.,T=uT*.5;vec3 C=vec3(1.),p=lp;int F=int(fxv+.5);
    if(F==1){float b=.5+.5*sin((p.z+p.y)*20.-T*4.5);E=pow(b,6.)*1.1+.06;C=vec3(1.,.66,.2);}
    else if(F==2){float k=nf(vec3(p.x*30.,p.y*22.-T*2.4,p.z*26.)+9.,30.)*.62+nf(vec3(p.x*72.,p.y*52.-T*5.,p.z*62.)+9.,72.)*.38;E=smoothstep(.46,.78,k)*1.9*(1.-.2*smoothstep(.3,1.,PX*30.))+.30*smoothstep(.3,1.,PX*30.);C=mix(vec3(1.,.13,.01),vec3(1.,.62,.12),smoothstep(.58,.82,k));}
    else if(F==3){float l=abs(nf(p*27.+vec3(0.,T*1.5,-T*1.1)+9.,27.)-.5),l2=abs(nf(p*52.+vec3(T*2.,0.,T*1.6)+9.,52.)-.5),f=smoothstep(.36,.66,nf(vec3(T*5.,3.,p.z*5.+9.),5.));E=(1.-smoothstep(0.,.06+PX*22.,l))*(.45+1.9*f)*.06/(.06+PX*14.)*(1.-smoothstep(.2,.8,PX*27.))+.10*smoothstep(.2,.8,PX*27.)+(1.-smoothstep(0.,.03+PX*42.,l2))*f*.8*.03/(.03+PX*26.)*(1.-smoothstep(.2,.8,PX*52.));C=vec3(.22,.6,1.);}
    else if(F==4){C=.5+.5*cos(6.283*(vec3(0.,.33,.67)+(p.z+p.y)*1.5-T*.3));C*=C;E=.55;a=mix(a,C,.35*mk);}
    else if(F==5){float b=nf(p*vec3(14.,20.,14.)+vec3(0.,-T*.5,T*.3)+9.,20.),t=nf(p*170.+9.,170.);E=smoothstep(.52,.8,b)*.55+smoothstep(.78,.92,t)*(.5+.5*sin(T*4.+t*90.))*2.2;C=vec3(.45,.82,1.);}
    else if(F==6){vec3 u=p*15.+9.;u+=1.8*vec3(nf(u+T*.35,UF),nf(u.yzx-T*.3,UF),nf(u.zxy+T*.25,UF));float b=nf(u,UF),t=nf(p*190.+9.,190.);E=smoothstep(.42,.78,b)*.95+smoothstep(.84,.94,t)*(.5+.5*sin(T*3.+t*120.))*2.;C=mix(vec3(.28,.06,.95),vec3(.95,.2,.75),smoothstep(.5,.75,nf(u*.6+4.,UF)));}
    else if(F==7){vec3 u=vec3(p.x*13.,p.y*9.-T*1.1,p.z*11.)+9.;u+=1.5*vec3(nf(u*.9+T*.4,UF),0.,nf(u.zxy*.9-T*.35,UF));float b=nf(u,UF)*.65+nf(u*2.3+3.,UF*2.3)*.35;E=smoothstep(.4,.82,b)*.75;a=mix(a,vec3(.2,.1,.3),smoothstep(.3,.6,b)*.55*mk);C=mix(vec3(.24,.04,.62),vec3(.62,.24,1.),smoothstep(.55,.85,b));}
    gEmi+=C*E*mk;}
  g*=1.-.75*NV;if(h!=0.){vec3 x=dFdx(we),y=dFdy(we),r1=cross(y,n),r2=cross(n,x);float t=dot(x,r1);n=normalize(abs(t)*n-sign(t)*(dFdx(h)*r1+dFdy(h)*r2));}
  if(!gl_FrontFacing&&dot(n,v)<0.)n=-n;
  float rim=pow(1.-max(dot(n,v),0.),3.);
  o=vec4(shade(a*mix(.55,1.,ao),n,w,ao*(.95+.7*rim),em,g*ao),1.);}`,
  depthF: `#version 300 es
precision highp float;void main(){}`,
  skyV: `#version 300 es
const vec2 P[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 u;void main(){u=P[gl_VertexID];gl_Position=vec4(u,.99999,1.);}`,
  skyF: `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform mat4 uInv;uniform vec3 uSun,uZen,uHor,uSunC;uniform float uT;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){vec4 q=uInv*vec4(u,1.,1.);vec3 d=normalize(q.xyz/q.w);
 vec3 c=mix(uHor,uZen,pow(max(d.y,0.),.55));
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,900.)*4.+pow(s,24.)*.28+pow(s,4.)*.1);
 if(d.y>.01){vec2 p=d.xz/(d.y+.12)*1.1+uT*.006;float k=fb(p);float m=smoothstep(.5,.72,k)*smoothstep(.01,.22,d.y);
  float lit=clamp((k-fb(p+uSun.xz*.18))*3.+.65,0.,1.);c=mix(c,mix(uHor*.82,vec3(1.,.98,.93),lit),m*.9);}
 o=vec4(c,1.);}`,
  partV: `#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 c;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 q;out vec4 col;
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;col=c;gl_Position=uVP*vec4(a.xyz+(uR*q.x+uU*q.y)*a.w,1.);}`,
  partF: `#version 300 es
precision highp float;in vec2 q;in vec4 col;out vec4 o;void main(){float d=dot(q,q);if(d>1.)discard;float k=1.-d;k*=k;o=col*k;}`
};

// ---------- renderer ----------
class Renderer {
  constructor(cv) {
    this.cv = cv;
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.P = {};
    for (const [k, v, f] of [['st', 'staticV', 'staticF'], ['dy', 'dynV', 'dynF'], ['ch', 'chV', 'chF'], ['stD', 'staticV', 'depthF'], ['dyD', 'dynV', 'depthF'], ['sky', 'skyV', 'skyF'], ['pa', 'partV', 'partF']])
      this.P[k] = this.prog(SH[v], SH[f]);
    this.scale = 1; this.shadows = true;
    this.lights = [];
    // stínová mapa
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // primitiva s instancováním
    this.prims = {};
    for (const [k, g] of Object.entries({ box: geoBevel(.09), cyl: geoCyl(16), ball: geoBall(16, 10) })) this.prims[k] = this.instMesh(g);
    this.mesh = new Map();
    // částice
    this.pVao = gl.createVertexArray(); gl.bindVertexArray(this.pVao); this.pBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.pData = new Float32Array(1600 * 8); this.pN = 0;
    this.emptyVao = gl.createVertexArray();
    gl.bindVertexArray(null);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  instMesh(g) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
    return { vao, ib, n: g.length / 6, data: new Float32Array(20 * 1400), c: 0 };
  }
  addMesh(key, m) {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(), x = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [4, 24], [3, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null);
    this.mesh.set(key, { vao, ib, bf: [b, x, ib], n: m.i.length, d: [] });
  }
  dropMesh(key) { const m = this.mesh.get(key); if (!m) return; for (const b of m.bf) this.gl.deleteBuffer(b); this.gl.deleteVertexArray(m.vao); this.mesh.delete(key); }
  drawMesh(key, M, c, em) { this.mesh.get(key).d.push(M[0], M[1], M[2], M[3], M[4], M[5], M[6], M[7], M[8], M[9], M[10], M[11], M[12], M[13], M[14], M[15], c[0], c[1], c[2], em); }
  flushMesh(P) {
    const gl = this.gl; gl.useProgram(P.p); for (const m of this.mesh.values()) if (m.d.length) { gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.d.length / 20); }
  }
  // jedna součástka: primitivum v soustavě M
  part(prim, M, x, y, z, sx, sy, sz, col, em = 0, rx = 0, ry = 0, rz = 0) {
    const p = this.prims[prim]; if (p.c >= 1400) return;
    const L = M4.trs(x, y, z, sx, sy, sz, rx, ry, rz), o = p.c * 20;
    M4.mul(M, L, _tmp); p.data.set(_tmp, o); p.data[o + 16] = col[0]; p.data[o + 17] = col[1]; p.data[o + 18] = col[2]; p.data[o + 19] = em; p.c++;
  }
  particle(x, y, z, s, r, g, b, a) { if (this.pN >= 1600) return; this.pData.set([x, y, z, s, r, g, b, a], this.pN++ * 8); }
  setWorld(mesh, env, bound) {
    const gl = this.gl;
    if (this.world) { gl.deleteVertexArray(this.world.vao); gl.deleteBuffer(this.world.b); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [4, 24], [1, 40], [4, 44]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 60, o); });
    gl.bindVertexArray(null);
    this.world = { vao, b, n: mesh.length / 15, cast: mesh.cast ?? mesh.length / 15 }; this.env = env;
    const s = env.sun, l = Math.hypot(...s); env.sunN = s.map(v => v / l);
    const V = M4.look(env.sunN[0] * 80, env.sunN[1] * 80, env.sunN[2] * 80, 0, 0, 0);
    this.shadowVP = M4.mul(M4.ortho(-bound, bound, -bound, bound, 5, 170), V);
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2) * this.scale, w = Math.max(2, Math.round(this.cv.clientWidth * d)), h = Math.max(2, Math.round(this.cv.clientHeight * d));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
  }
  flushInst(P) {
    const gl = this.gl; gl.useProgram(P.p);
    for (const p of Object.values(this.prims)) if (p.c) {
      gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.ib);
      gl.bufferData(gl.ARRAY_BUFFER, p.data.subarray(0, p.c * 20), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, p.n, p.c);
    }
  }
  clearInst() { for (const p of Object.values(this.prims)) p.c = 0; for (const m of this.mesh.values()) m.d.length = 0; Skin.list.length = 0; }
  common(P, VP, eye, t) {
    const gl = this.gl, e = this.env, u = P.u; gl.useProgram(P.p);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uSun, e.sunN); gl.uniform3fv(u.uSunCol, e.sunCol); gl.uniform3fv(u.uSkyA, e.skyA); gl.uniform3fv(u.uGroundA, e.groundA);
    gl.uniform3fv(u.uFog, e.fog); gl.uniform1f(u.uFogD, e.fogD); gl.uniform3fv(u.uEye, eye); gl.uniformMatrix4fv(u.uShadow, false, this.shadowVP); gl.uniform1f(u.uSh, this.shadows ? 1 : 0);
    gl.uniform1i(u.uDepth, 0); if (u.uT) gl.uniform1f(u.uT, t);
    const pl = new Float32Array(16), pc = new Float32Array(12);
    this.lights.slice(0, 4).forEach((l, i) => { pl.set([l.x, l.y, l.z, l.r], i * 4); pc.set([l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k], i * 3); });
    gl.uniform4fv(u.uPL, pl); gl.uniform3fv(u.uPC, pc);
  }
  // cam: {m: matice kamery ve světě, fov}; view(): nakreslí zbraň v ruce
  frame(cam, t, drawWorld, drawView) {
    const gl = this.gl; this.resize(); const W = this.cv.width, H = this.cv.height;
    const V = M4.rigidInv(cam.m), P = M4.persp(cam.fov, W / H, .06, 600), off_ = P[8] = -(cam.off || 0), VP = this.VP = M4.mul(P, V), eye = [cam.m[12], cam.m[13], cam.m[14]];
    this.clearInst(); this.pN = 0; drawWorld();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
    if (this.shadows) {
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      gl.useProgram(this.P.stD.p); gl.uniformMatrix4fv(this.P.stD.u.uVP, false, this.shadowVP); gl.bindVertexArray(this.world.vao); gl.drawArrays(gl.TRIANGLES, 0, this.world.cast);
      gl.useProgram(this.P.dyD.p); gl.uniformMatrix4fv(this.P.dyD.u.uVP, false, this.shadowVP); this.flushInst(this.P.dyD); this.flushMesh(this.P.dyD); Skin.flush(true, this.shadowVP);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    this.common(this.P.st, VP, eye, t); gl.bindVertexArray(this.world.vao); gl.drawArrays(gl.TRIANGLES, 0, this.world.n);
    this.common(this.P.dy, VP, eye, t); this.flushInst(this.P.dy); this.common(this.P.ch, VP, eye, t); this.flushMesh(this.P.ch); Skin.flush(false, VP, eye, t);
    // obloha
    const S = this.P.sky; gl.useProgram(S.p); const R = new Float32Array(cam.m); R[12] = R[13] = R[14] = 0;
    const iP = new Float32Array(16); iP[0] = 1 / P[0]; iP[5] = 1 / P[5]; iP[11] = 1 / P[14]; iP[14] = -1; iP[15] = P[10] / P[14];
    gl.uniformMatrix4fv(S.u.uInv, false, M4.mul(R, iP)); gl.uniform3fv(S.u.uSun, this.env.sunN); gl.uniform3fv(S.u.uZen, this.env.zen); gl.uniform3fv(S.u.uHor, this.env.hor); gl.uniform3fv(S.u.uSunC, this.env.sunGlow); gl.uniform1f(S.u.uT, t);
    gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.pN) this.drawParts(VP, cam.m);
    if (drawView) {
      gl.clear(gl.DEPTH_BUFFER_BIT); this.clearInst(); this.pN = 0;
      const VP2 = M4.mul(M4.persp(1.02, W / H, .02, 20), V); drawView();
      this.common(this.P.dy, VP2, eye, t); this.flushInst(this.P.dy); this.common(this.P.ch, VP2, eye, t); this.flushMesh(this.P.ch); Skin.flush(false, VP2, eye, t); if (this.pN) this.drawParts(VP2, cam.m);
    }
    gl.bindVertexArray(null);
  }
  // malý čtvercový náhled na jednobarevném pozadí; volající si obraz hned zkopíruje
  thumb(px, cam, bg, draw) {
    const gl = this.gl; this.cv.width = this.cv.height = px; const VP = M4.mul(M4.persp(cam.fov, 1, .05, 50), M4.rigidInv(cam.m)), sh = this.shadows, li = this.lights; this.shadows = false; this.lights = []; this.clearInst(); this.pN = 0; draw();
    gl.viewport(0, 0, px, px); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(...bg, 1); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const eye = [cam.m[12], cam.m[13], cam.m[14]]; this.common(this.P.dy, VP, eye, 0); this.flushInst(this.P.dy); this.common(this.P.ch, VP, eye, 0); this.flushMesh(this.P.ch); Skin.flush(false, VP, eye, 1); gl.bindVertexArray(null); this.shadows = sh; this.lights = li;
  }
  drawParts(VP, m) {
    const gl = this.gl, p = this.P.pa; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3f(p.u.uR, m[0], m[1], m[2]); gl.uniform3f(p.u.uU, m[4], m[5], m[6]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(this.pVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf); gl.bufferData(gl.ARRAY_BUFFER, this.pData.subarray(0, this.pN * 8), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pN); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  project(x, y, z) {
    const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .1) return null;
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.cv.clientWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.cv.clientHeight, w];
  }
}
const _tmp = new Float32Array(16);

// ---------- geometrie ----------
function geoBevel(b) {
  const o = [], h = .5, i = h - b, tri = (n, ...v) => { const l = Math.hypot(...n); for (const p of v) o.push(...p, n[0] / l, n[1] / l, n[2] / l); };
  // bod rohu (sx,sy,sz) ležící na stěně kolmé k ose a
  const pt = (s, a) => s.map((v, k) => v * (k === a ? h : i));
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const c = [0, 0, 0]; c[a] = s; c[u] = x; c[v] = y; return pt(c, a); }), n = [0, 0, 0]; n[a] = s;
    tri(n, q[0], q[1], q[2], q[0], q[2], q[3]);
    for (const t of [-1, 1]) { // hrana mezi osami a a u
      const c1 = [0, 0, 0], c2 = [0, 0, 0]; c1[a] = c2[a] = s; c1[u] = c2[u] = t; c1[v] = -1; c2[v] = 1; const m = [0, 0, 0]; m[a] = s; m[u] = t;
      const A = pt(c1, a), B = pt(c2, a), C = pt(c2, u), D = pt(c1, u); tri(m, A, B, C, A, C, D);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; tri(s, pt(s, 0), pt(s, 1), pt(s, 2)); }
  return o;
}
function geoCyl(n) {
  const o = []; for (let i = 0; i < n; i++) {
    const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
    const v = (p, y, nn) => o.push(p[0] * .5, y, p[1] * .5, ...nn), nA = [A[0], 0, A[1]], nB = [B[0], 0, B[1]];
    v(A, -.5, nA); v(B, -.5, nB); v(B, .5, nB); v(A, -.5, nA); v(B, .5, nB); v(A, .5, nA);
    for (const s of [-1, 1]) { o.push(0, s * .5, 0, 0, s, 0); v(A, s * .5, [0, s, 0]); v(B, s * .5, [0, s, 0]); }
  } return o;
}
function geoBall(n, m) {
  const o = [], p = (i, j) => { const a = i / n * 6.28319, b = j / m * 3.14159, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); o.push(x * .5, y * .5, z * .5, x, y, z); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { p(i, j); p(i + 1, j); p(i + 1, j + 1); p(i, j); p(i + 1, j + 1); p(i, j + 1); } return o;
}
// kvádry mapy → mřížka vrcholů s předpočítaným zastíněním koutů
function buildWorldMesh(boxes, tris, bake) { // tris = hotové trojúhelníky (listí, stromy, střechy)
  const out = tris ? tris.slice() : [], solid = boxes.filter(b => !b.deco);
  const dirs = []; for (let i = 0; i < 18; i++) { const y = (i + .5) / 18, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  let cast = -1; // strop se do stínů nekreslí, jinak by v hale byla tma
  for (const b of boxes) { if (b.hid) continue; if (b.ns && cast < 0) cast = out.length; for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
    if (b.deco && a === 1 && s === 0) continue;
    const u = (a + 1) % 3, v = (a + 2) % 3, lu = b.max[u] - b.min[u], lv = b.max[v] - b.min[v], step = b.deco ? 999 : 1.25;
    const nu = Math.max(1, Math.round(lu / step)), nv = Math.max(1, Math.round(lv / step)), n = [0, 0, 0]; n[a] = s ? 1 : -1;
    const near = b.deco ? [] : solid.filter(c => c !== b && c.min[a] < b.max[a] + 4 && c.max[a] > b.min[a] - 4 && c.min[u] < b.max[u] + 4 && c.max[u] > b.min[u] - 4 && c.min[v] < b.max[v] + 4 && c.max[v] > b.min[v] - 4);
    const g = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const p = [0, 0, 0]; p[a] = s ? b.max[a] : b.min[a]; p[u] = b.min[u] + lu * i / nu; p[v] = b.min[v] + lv * j / nv;
      let ao = 1; if (near.length) {
        const o = [p[0] + n[0] * .06, p[1] + n[1] * .06, p[2] + n[2] * .06]; let k = 0;
        for (const d0 of dirs) { const d = [0, 0, 0]; d[a] = d0[1] * n[a]; d[u] = d0[0]; d[v] = d0[2]; let t = 3.5; for (const c of near) { const h = rayBox(o, d, c, t); if (h >= 0 && h < t) t = h; } k += t / 3.5; }
        ao = .22 + .78 * k / dirs.length;
      }
      g.push([...p, ...n, b.c[0], b.c[1], b.c[2], ao, b.mat, lu * i / nu, lu, lv * j / nv, lv]);
    }
    const G = (i, j) => g[i * (nv + 1) + j];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const A = G(i, j), B = G(i + 1, j), C = G(i + 1, j + 1), D = G(i, j + 1);
      if (A[9] + C[9] > B[9] + D[9]) out.push(A, B, C, A, C, D); else out.push(A, B, D, B, C, D);
    }
  } }
  // zapečené lampy: ztlumí nebo přisvětlí vrchol a obarví ho; stíní jen velké kvádry
  if (bake) { const big = solid.filter(b => { const s = [0, 1, 2].map(i => b.max[i] - b.min[i]).sort((p, q) => q - p); return s[1] > 1.4 && !b.hid; }), g = 1 / 2.2, near = bake.L.map(l => big.filter(b => { let d = 0; for (let i = 0; i < 3; i++) { const p = [l.x, l.y, l.z][i], q = Math.max(b.min[i] - p, 0, p - b.max[i]); d += q * q; } return d < l.r * l.r; })), done = new Map();
    for (const [n, v] of out.entries()) { if (v[10] === 6) continue; let c = done.get(v); if (!c) { c = bake.amb.slice(); bake.L.forEach((l, i) => { const x = l.x - v[0], y = l.y - v[1], z = l.z - v[2], d = Math.hypot(x, y, z); if (d >= l.r || !l.k) return; const nl = (x * v[3] + y * v[4] + z * v[5]) / (d || 1), q = 1 - d * d / (l.r * l.r), k = l.k * q * q * (.22 + .78 * Math.max(0, nl)); if (k < .02) return; const o = [v[0] + v[3] * .05, v[1] + v[4] * .05, v[2] + v[5] * .05], u = [x / d, y / d, z / d]; for (const b of near[i]) { const h = rayBox(o, u, b, d - .25); if (h >= 0) return; } for (let j = 0; j < 3; j++) c[j] += l.c[j] * k; }); done.set(v, c); }
      const Y = c[0] * .3 + c[1] * .59 + c[2] * .11, w = v.slice(); for (let j = 0; j < 3; j++) w[6 + j] *= (c[j] / Y) ** g; w[9] *= Y; out[n] = w; } }
  // poslední 4 čísla vrcholu: vzdálenost od hran kvádru
  const f = new Float32Array(out.length * 15); out.forEach((v, i) => { f.set(v, i * 15); if (v.length < 15) f.set([9, 18, 9, 18], i * 15 + 11); }); f.cast = cast < 0 ? out.length : cast; return f;
}
// paprsek proti kvádru; vrací vzdálenost nebo -1
function rayBox(o, d, b, max) {
  let t0 = 0, t1 = max;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < b.min[i] || o[i] > b.max[i]) return -1; continue; }
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i]; if (a > c) { const x = a; a = c; c = x; }
    if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return -1;
  } return t0;
}

// ---------- zvuk (vše syntetické) ----------
const Snd = {
  ctx: null, vol: .6, voice: {}, shot: {}, said: null,
  start() {
    if (this.ctx) { this.ctx.resume?.().catch(() => { }); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createGain(); this.out.gain.value = this.vol;
      const cmp = c.createDynamicsCompressor(); this.out.connect(cmp); cmp.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const [L, to] of [[VOICE, this.voice], [SHOTS, this.shot]]) for (const k in L) c.decodeAudioData(Uint8Array.from(atob(L[k]), q => q.charCodeAt(0)).buffer).then(b => { to[k] = b; }, () => { });
    } catch { this.ctx = null; }
  },
  // hlasová hláška; nová utne předchozí, aby se nepřekrývaly
  say(k, vol = 1) {
    const c = this.ctx, b = this.voice[k]; if (!c || !b) return false; const t = c.currentTime; if (this.said) { this.said.g.gain.setTargetAtTime(0, t, .03); try { this.said.s.stop(t + .15); } catch { } }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(this.out); s.start(t + .02); this.said = { s, g, k }; return true;
  },
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; },
  // nahraný zvuk: rate drobně mění výšku, aby dávka nezněla strojově; muf tlumí zvuk za zdí
  sample(b, vol, pan, dl = 0, rate = 1, muf = 0) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); let n = s; if (muf) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; n.connect(f); n = f; } n.connect(g); g.connect(p); p.connect(this.out); s.start(c.currentTime + dl); },
  play(name, vol = 1, pan = 0, muf = 0) {
    const c = this.ctx; if (!c || vol < .015) return; const smp = this.shot[{ w1: 's1', w6: 's6', w3: 's3' }[name] || name]; if (smp) return this.sample(smp, vol, pan, 0, /^(s\d|w\d|bren)/.test(name) ? .96 + Math.random() * .08 : 1, muf); const t = c.currentTime, g = c.createGain(), p = c.createStereoPanner(); g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.out);
    const tone = (f0, f1, len, v, type = 'square', dl = 0) => { const o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + dl); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dl + len); e.gain.setValueAtTime(v, t + dl); e.gain.exponentialRampToValueAtTime(.001, t + dl + len); o.connect(e); e.connect(g); o.start(t + dl); o.stop(t + dl + len); };
    const nz = (f0, f1, len, v, type = 'lowpass', dl = 0) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(f0, t + dl); f.frequency.exponentialRampToValueAtTime(f1, t + dl + len); e.gain.setValueAtTime(v, t + dl); e.gain.exponentialRampToValueAtTime(.001, t + dl + len); s.connect(f); f.connect(e); e.connect(g); s.start(t + dl, Math.random() * .5, len); };
    switch (name) {
      case 'w0': nz(900, 2600, .13, .35, 'bandpass'); break;
      case 'w1': nz(5200, 700, .09, .5); tone(330, 90, .07, .22); break;
      case 'w2': nz(3200, 180, .28, .95); tone(150, 45, .18, .5, 'triangle'); break;
      case 'beam': tone(1900, 140, .55, .3, 'sawtooth'); tone(420, 55, .75, .5, 'sine'); tone(2600, 700, .9, .1, 'sine', .04); nz(9000, 500, .5, .45, 'bandpass'); break;
      case 'bren': nz(5200, 700, .1, .5); tone(260, 70, .08, .26); break;
      case 'awp': nz(3200, 180, .5, .9); tone(160, 40, .4, .6, 'sine'); break;
      case 's20': nz(3600, 400, .13, .7); tone(210, 60, .1, .35); break;
      case 's27': nz(5200, 700, .09, .5); tone(330, 90, .07, .22); break;
      case 'w3': nz(8000, 300, .4, .7); tone(900, 60, .25, .32, 'sawtooth'); break;
      case 'w4': tone(210, 620, .13, .4, 'sine'); nz(900, 300, .1, .3); break;
      case 'w5': nz(1400, 240, .42, .8); tone(120, 50, .3, .5, 'sawtooth'); break;
      case 'w6': nz(3600, 400, .13, .7); tone(210, 60, .1, .35); break;
      case 'w7': nz(6000, 900, .08, .5); tone(520, 160, .07, .25); break;
      case 'w8': nz(4200, 160, .32, .95); tone(240, 45, .2, .5, 'triangle'); break;
      case 'w9': nz(7000, 400, .2, .65); tone(700, 90, .14, .3, 'sawtooth'); break;
      case 'w10': nz(2800, 120, .38, 1.1); tone(120, 36, .26, .6, 'triangle'); tone(660, 220, .2, .1, 'sine', .03); break;
      case 'w11': nz(4600, 200, .26, .85); tone(300, 60, .16, .42, 'triangle'); tone(1320, 880, .22, .07, 'sine', .02); break;
      case 'w12': tone(160, 720, .3, .4, 'sine'); tone(820, 300, .35, .16, 'triangle'); nz(1200, 300, .22, .4); break;
      case 'w13': nz(2600, 900, .07, .4, 'bandpass'); tone(420, 140, .08, .26, 'triangle'); break;
      case 'w14': nz(2200, 90, .5, 1.1); tone(180, 30, .42, .7, 'sawtooth'); tone(980, 240, .4, .12, 'sine'); break;
      case 'w16': nz(5000, 600, .09, .55); tone(400, 110, .08, .28); break;
      case 'w15': case 'w17': nz(500, 2100, .2, .42, 'bandpass'); break;
      case 'mk2': tone(392, 392, .1, .2, 'sawtooth'); tone(587, 587, .22, .22, 'sawtooth', .09); break;
      case 'mk3': [392, 587, 784].forEach((f, i) => tone(f, f, i === 2 ? .3 : .1, .2, 'sawtooth', i * .085)); break;
      case 'mk4': [392, 494, 587, 784].forEach((f, i) => tone(f, f * (i === 3 ? 1.02 : 1), i === 3 ? .42 : .1, .2, 'sawtooth', i * .08)); nz(3000, 200, .4, .3); break;
      case 'mk5': nz(2400, 60, 1, .9); tone(82, 30, .8, .8, 'sine'); [294, 392, 587, 784, 1175].forEach((f, i) => tone(f, f, i === 4 ? .8 : .13, .17, 'sawtooth', .12 + i * .1)); tone(588, 588, .9, .12, 'square', .52); break;
      case 'flame': nz(700, 1500, .12, .3, 'bandpass'); break;
      case 'zap': nz(6500, 2500, .08, .3, 'bandpass'); tone(rnd(700, 1500), 180, .08, .13, 'sawtooth'); break;
      case 'ice': nz(5200, 700, .16, .6); tone(1700, 900, .18, .13, 'triangle'); tone(2500, 2100, .24, .07, 'sine', .02); break;
      case 'bow': tone(230, 90, .16, .4, 'triangle'); nz(2600, 700, .12, .35, 'bandpass'); tone(1200, 1500, .25, .05, 'sine'); break;
      case 'heavy': nz(260, 1500, .42, .6, 'bandpass'); tone(90, 180, .35, .2, 'sine'); break;
      case 'clang': tone(1900, 1500, .16, .2, 'triangle'); tone(2730, 2500, .22, .1, 'sine'); nz(5000, 1500, .08, .4); break;
      case 'chop': nz(1200, 160, .16, .8); tone(130, 50, .14, .4, 'triangle'); break;
      case 'rl0': nz(3000, 1200, .05, .35, 'bandpass'); tone(260, 180, .05, .12); break;
      case 'rl1': tone(700, 1150, .16, .12, 'sine'); nz(2200, 1500, .05, .25, 'bandpass'); break;
      case 'rl2': nz(2400, 700, .07, .5, 'bandpass'); tone(190, 120, .07, .2); break;
      case 'boom': nz(1900, 70, .75, 1.1); tone(95, 28, .55, .9, 'sine'); break;
      case 'hit': tone(1250, 1250, .05, .22, 'sine'); break;
      case 'head': tone(1500, 1500, .05, .25, 'sine'); tone(2250, 2250, .09, .22, 'sine', .04); break;
      case 'kill': tone(520, 520, .08, .22, 'triangle'); tone(780, 780, .09, .22, 'triangle', .07); tone(1040, 1040, .16, .22, 'triangle', .14); break;
      case 'hurt': tone(190, 90, .14, .4, 'sawtooth'); break;
      case 'padl': nz(260, 70, .16, .9); tone(90, 38, .16, .5); break;
      case 'die': nz(900, 160, .2, .45); tone(340, 50, .5, .35, 'sawtooth'); break;
      case 'jump': tone(180, 300, .09, .12, 'sine'); break;
      case 'gate': tone(620, 90, .38, .3, 'sine'); tone(140, 980, .42, .16, 'triangle', .06); nz(700, 4200, .4, .32, 'bandpass'); break;
      case 'lvl': [392, 523, 659, 1047].forEach((f, i) => tone(f, f, i === 3 ? .5 : .12, .16, 'triangle', i * .09)); break;
      case 'pad': tone(180, 900, .32, .35, 'triangle'); nz(500, 3000, .28, .25, 'bandpass'); break;
      case 'pick': tone(620, 930, .09, .25, 'triangle'); tone(930, 1240, .12, .22, 'triangle', .08); break;
      case 'clack': nz(1500, 500, .05, .3, 'bandpass'); tone(260, 150, .06, .16, 'triangle'); tone(1900, 1500, .05, .03, 'sine', .01); break; // dřevěná chůda, kovový hrot
      case 'krup': nz(2600, 700, .06, .55, 'bandpass'); nz(900, 260, .16, .5); tone(140, 60, .14, .4, 'triangle'); break; // meč projede lebkou
      case 'drap': nz(5200, 2600, .028, .2, 'bandpass'); tone(1250, 520, .03, .07, 'triangle'); break; // dráp o zem
      case 'praskot': for (let i = 0; i < 5; i++) nz(3600 - i * 300, 1500, .03, .16, 'bandpass', i * .055); break; // krunýř
      case 'sykot': nz(5200, 2300, 1.15, .3, 'bandpass'); nz(1700, 600, .9, .26, 'bandpass', .06); tone(170, 62, .95, .12, 'sawtooth', .04); for (let i = 0; i < 9; i++) nz(2600, 1200, .035, .14, 'bandpass', .12 + i * .075); break; // zasyčení
      case 'mlask': nz(700, 1900, .09, .22, 'bandpass'); nz(1500, 380, .13, .26, 'bandpass'); tone(190, 95, .12, .12, 'sine', .04); break; // kousnutí
      case 'clack2': nz(1100, 320, .07, .42, 'bandpass'); tone(190, 95, .09, .24, 'triangle'); tone(1500, 1150, .07, .035, 'sine', .012); break;
      case 'step': nz(700, 250, .06, .16); break;
      case 'sw': nz(2600, 1200, .05, .18, 'bandpass'); break;
      case 'dry': tone(420, 300, .04, .15); break;
      case 'horn': tone(392, 392, .25, .25, 'sawtooth'); tone(523, 523, .5, .25, 'sawtooth', .2); break;
    }
  }
};
