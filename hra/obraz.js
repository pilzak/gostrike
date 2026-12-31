// Obraz: povrchy map, odrazy v podlaze, zastínění koutů, záře světel a barevné ladění.
// Úrovně podle cfg.q: 0 rychlá (kreslí se rovnou), 1 střední (povrchy, záře, ladění), 2 plná (navíc odrazy a zastínění koutů).
'use strict';

const PLAIN = [SH.staticV, SH.staticF]; // jednoduché povrchy pro rychlou kvalitu
SH.staticV = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in float m;layout(location=4)in vec4 g;
uniform mat4 uVP;out vec3 w,vn_;out vec4 col,ed;flat out float mat;
void main(){w=p;vn_=n;col=c;mat=m;ed=g;gl_Position=uVP*vec4(p,1.);}`;

// materiály map: 0 hladký, 1 panely, 2 kameny, 3 plech, 4 prkna, 5 písek/tráva, 6 svítící, 7 okna, 8 výstražné pruhy
SH.staticF = `#version 300 es
precision highp float;in vec3 w,vn_;in vec4 col,ed;flat in float mat;out vec4 o;uniform float uT,uQ;uniform vec3 uRef;uniform vec2 uRes;uniform sampler2D uRefl;${LIGHT_GLSL}
// šum i s jeho sklonem, aby z něj šel spočítat hrbolatý povrch
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),e=hash(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y,d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2;}
void main(){
  vec3 n=normalize(vn_),v=normalize(uEye-w),A=abs(n),a=col.rgb;float em=0.,gl=.06,ao=col.a,dist=length(uEye-w),fine=clamp(1.3-dist/45.,0.,1.),nr=clamp(1.25-dist/14.,0.,1.)*step(.5,uQ);int m=int(mat+.5);
  bool ax=max(A.x,max(A.y,A.z))>.995;vec3 T=A.x>.5?vec3(0,0,1):vec3(1,0,0),B=A.y>.5?vec3(0,0,1):vec3(0,1,0);vec2 u=A.y>.5?w.xz:A.x>.5?w.zy:w.xy,g=vec2(0);float px=max(length(dFdx(u)),length(dFdy(u))),far=smoothstep(.10,.45,px);fine*=1.-smoothstep(.035,.16,px);nr*=1.-smoothstep(.008,.03,px);
  float big=vn(u*.35)*.6+vn(u*1.3)*.4;
  // hrany kvádrů: zaoblené světlo a otlučené okraje
  float wear=0.;if(ax&&uQ>.5&&m!=6){vec3 U=A.x>.5?vec3(0,1,0):A.y>.5?vec3(0,0,1):vec3(1,0,0),V=A.x>.5?vec3(0,0,1):A.y>.5?vec3(1,0,0):vec3(0,1,0);vec2 s=vec2(ed.x<ed.y*.5?-1.:1.,ed.z<ed.w*.5?-1.:1.),q=vec2(min(ed.x,ed.y-ed.x),min(ed.z,ed.w-ed.z));
    float r=.028;vec2 k=1.-smoothstep(0.,r,q);k*=clamp(1.4-dist/22.,0.,1.)*step(vec2(.12),ed.yw);n=normalize(n+U*s.x*k.x*.85+V*s.y*k.y*.85);float e=min(q.x,q.y);wear=(1.-smoothstep(.0,.055,e+.05*fb(u*9.)-.012))*clamp(1.2-dist/30.,0.,1.);}
  if(m==9){float r=pow(1.-max(dot(n,v),0.),2.2);vec3 d2=nd(u*vec2(70.,64.));a*=.84+.22*fb(u*2.6)+.10*(d2.x-.5)*nr;a=mix(a,min(a*1.7+.02,vec3(1.)),r*.55);g+=d2.yz*.05*nr;gl=.02;} // samet
  else if(m==10){vec3 r=reflect(-v,n);float e=smoothstep(-.5,.9,r.y+.5*vn(r.xz*3.+w.xz*.6)),or=fb(u*9.);a*=.42+.95*e;a=mix(a,min(a*1.45+vec3(.12,.07,.02),vec3(1.)),pow(e,4.)*.55);a*=.82+.3*or;gl=1.1;} // zlacení
  else if(m==11){vec2 q=u*.8,id=floor(q),f=abs(fract(q)-.5);float ch=ax&&A.y>.5?mod(id.x+id.y,2.):0.,ve=abs(fb(u*1.3+hash(id)*7.)-.5);a=mix(a,vec3(.20,.10,.10),ch*.86);a*=.9+.14*fb(u*3.);a=mix(a,mix(vec3(.55,.48,.44),vec3(.62,.42,.3),ch),smoothstep(.03,.0,ve)*.5*fine);if(A.y>.5)a*=1.-.35*smoothstep(.488,.497,max(f.x,f.y))*fine;gl=.8;} // mramor
  else if(m==12){vec2 q=u/vec2(.8,1.1);vec2 f=abs(fract(q)-.5),h=abs(fract(q+.5)-.5);float la=abs(f.x+f.y-.5),r=length(f),t=atan(f.x,f.y),r2=length(h),t2=atan(h.x,h.y),o=smoothstep(.022,.008,la)*.7;o=max(o,smoothstep(.012,-.012,r-.17-.055*cos(t*4.))*smoothstep(-.012,.012,r-.075));o=max(o,smoothstep(.012,-.012,r2-.11-.05*cos(t2*8.)));a*=.86+.10*fb(u*4.);a=mix(a,a*1.45+vec3(.03,.016,.008),o*.42*(1.-far));gl=.10+.3*o;g*=0.;} // tapeta
  else if(m==13){a*=.92+.12*fb(u*1.2);vec3 d2=nd(u*47.);g+=d2.yz*.02*nr;gl=.08;} // štuk
  else if(!ax){a*=.86+.28*big;}
  else if(m==0||m==1){
    float st=fb(u*vec2(1.6,.55)+3.),sp=fb(u*6.);a*=.80+.30*big;a*=mix(1.,.74,smoothstep(.52,.75,st)*(m==1?1.:.6));a=mix(a,vec3(dot(a,vec3(.33)))*1.06,.18*sp);a*=.93+.14*sp;gl=.10+.25*smoothstep(.45,.7,sp);
    vec3 d1=nd(u*23.),d2=nd(u*61.);g+=(d1.yz*.05+d2.yz*.045)*nr;a*=1.-.07*nr*smoothstep(.55,.95,d2.x);
    if(m==1){vec2 q=u/2.,f=fract(q),e=abs(f-.5),id=floor(q);float t=hash(id),s=smoothstep(.483,.494,max(e.x,e.y));a*=.88+.22*t;a*=1.-.55*s*fine;vec2 sg=sign(f-.5);g+=sg*vec2(smoothstep(.474,.485,e.x)*step(e.x,.494),smoothstep(.474,.485,e.y)*step(e.y,.494))*.9*fine*step(.5,uQ);
      vec2 b=e-.43;float r=length(b);a*=1.-.5*fine*smoothstep(.019,.012,r);g+=sg*b/max(r,.002)*smoothstep(.022,.014,r)*smoothstep(.004,.012,r)*.9*nr;gl+=.18*t;
      float cr=abs(fb(u*1.1+id*3.7)-.5);a*=1.-.35*fine*smoothstep(.008,.0,cr)*smoothstep(.55,.66,vn(u*.8+id*5.))*.8;}
    a=mix(a,min(a*1.55+.05,vec3(1.)),wear*.55);}
  else if(m==2){vec2 q=u/vec2(1.6,.8);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q),id=floor(q),e=min(f,1.-f)*vec2(1.6,.8),s=sign(f-.5);float t=hash(id+3.),n1=fb(u*2.3+t*9.);e+=(n1-.5)*.035;float d=min(e.x,e.y),mo=1.-smoothstep(.012,.032,d);
    a*=.74+.40*t;a=mix(a,a*vec3(1.06,.97,.88),hash(id+9.));a*=.84+.28*n1;a=mix(a,a*.5,mo*fine);g+=(vec2(smoothstep(.055,.012,e.x)*s.x,smoothstep(.055,.012,e.y)*s.y)*(1.-mo)*.95+(vec2(hash(id+1.),hash(id+5.))-.5)*.16)*fine*step(.5,uQ);
    vec3 d1=nd(u*13.),d2=nd(u*41.);g+=(d1.yz*.07+d2.yz*.06)*nr;a*=1.-.13*nr*smoothstep(.62,.95,d1.x);a=mix(a,a*1.35,wear*.35);gl=.05;}
  else if(m==3){float p=u.x*12.566,c=cos(p),rib=.5+.5*sin(p);g.x-=c*.62*fine*step(.5,uQ);a*=mix(.80+.26*rib,.93,far);float r=fb(vec2(u.x*2.1,u.y*.45)+5.),r2=fb(u*5.);a*=.86+.24*big;float ru=smoothstep(.60,.74,r*.60+r2*.44)*.62;a=mix(a,mix(vec3(.33,.17,.09),vec3(.52,.29,.14),r2),ru);a=mix(a,vec3(.60,.62,.64),wear*.55);vec3 d2=nd(u*48.);g+=d2.yz*.05*nr*(1.+ru*2.);gl=.75*(1.-ru*.8);}
  else if(m==4){float px=u.x/.5,id=floor(px),f=fract(px),t=hash(vec2(id,2.)),e=min(f,1.-f)*.5;float len=u.y/3.+t*7.,j=abs(fract(len)-.5);vec3 gr=nd(vec2(u.x*46.,u.y*2.1+t*40.));float ring=fb(vec2(u.x*9.+t*20.,u.y*.8));a*=.72+.42*t;a*=.74+.30*gr.x+.26*ring;float ga=(1.-smoothstep(.006,.016,e))+smoothstep(.494,.498,j);a*=1.-.72*clamp(ga,0.,1.)*fine;
    g+=vec2((f<.5?-1.:1.)*smoothstep(.03,.008,e)*.8,0.)*fine*step(.5,uQ)+vec2(gr.y*.16,gr.z*.01)*nr;a=mix(a,a*1.5+.03,wear*.45);gl=.12;}
  else if(m==5){float k=fb(u*.55),k2=fb(u*3.1+4.);vec3 d1=nd(u*7.),d2=nd(u*vec2(31.,27.)),d3=nd(u*74.);bool gr=col.g>col.r*1.04&&col.g>col.b;if(gr){a=mix(a*.62,a*vec3(1.28,1.18,.86),k);a=mix(a,vec3(.16,.125,.085),smoothstep(.55,.72,k2*.6+big*.5)*.75);a*=.62+.75*d2.x*.6+.4*d3.x*nr*.6;}else a*=.70+.34*k+.20*k2+.10*d2.x;g+=(d1.yz*.16+d2.yz*.14+d3.yz*.10*nr)*fine*step(.5,uQ);gl=.03;}
  else if(m==6){em=.75;}
  else if(m==7){vec2 q=u/vec2(2.2,3.),f=fract(q),id=floor(q);float wall=step(.5,A.y),t=hash(id);vec2 e=abs(f-vec2(.5,.525));float in_=step(e.x,.3)*step(e.y,.275)*(1.-wall),fr=(step(e.x,.335)*step(e.y,.31)*(1.-wall)-in_)*(1.-far),mu=in_*(1.-far)*max(1.-smoothstep(.008,.014,abs(f.x-.5)),1.-smoothstep(.006,.011,abs(f.y-.6)));
    a*=.80+.28*big;a*=mix(1.,.8,smoothstep(.5,.75,fb(u*vec2(1.7,.4))));a=mix(a,a*.45,fr);vec3 r=reflect(-v,n);float y=r.y*.5+.5;vec3 gc=mix(vec3(.04,.06,.08)+uFog*.30,uFog*.75+uSkyA*.2,smoothstep(.3,.8,y+.12*vn(r.xy*3.+id)));gc*=.7+.5*t;
    float lit=step(.80,t)*step(dot(uFog,vec3(.33)),.4);gc=mix(gc,vec3(1.,.78,.45)*(.5+.4*hash(id+4.)),lit*.8);in_=mix(in_,.33*(1.-wall),far);a=mix(a,gc,in_*(1.-mu));a=mix(a,vec3(.13),mu*.8);em=lit*in_*(1.-mu)*.35;gl=in_*1.4;}
  else if(m==8){float s=step(.5,fract((u.x+u.y)*.9)),r=fb(u*5.);a=mix(vec3(.10,.10,.11),a,s);a*=.72+.38*r;a=mix(a,vec3(.33),smoothstep(.62,.74,fb(u*3.+8.)+wear*.3)*.7);gl=.2;}
  // špína v koutech a u země
  if(uQ>.5&&m!=6&&m<9){float di=smoothstep(.95,.35,ao+.35*(fb(u*1.7+11.)-.5));a=mix(a,a*vec3(.66,.62,.58),di*.6);gl*=1.-.6*di;}
  // naleštěná podlaha a louže zrcadlí scénu
  float k=0.;if(uQ>.5&&n.y>.9&&abs(w.y-uRef.z)<.06&&m!=6){float pu=smoothstep(.56,.63,fb(w.xz*.21+4.)*.8+vn(w.xz*1.7)*.2)*uRef.y;k=max(pu,uRef.x*(.55+.45*smoothstep(.35,.7,fb(w.xz*1.3))));a*=1.-.5*pu;g=mix(g,vec2(0),pu);gl=mix(gl,1.4,k);
    vec2 rp=(vec2(vn(w.xz*3.+uT*.5),vn(w.xz*3.-uT*.45+9.))-.5)*.10*pu;g*=1.-.6*k;g*=1.-.8*uRef.x;n=normalize(n-T*(g.x+rp.x)-B*(g.y+rp.y));vec2 s=gl_FragCoord.xy/uRes+n.xz*vec2(.10,.16)*(.4+.6*pu);vec3 R=vec3(0);if(uRef.x+uRef.y>0.){float bl=.0012+.0035*uRef.x*(1.-pu)*smoothstep(12.,1.,dist);float q=hash(gl_FragCoord.xy)*6.283;for(int i=0;i<5;i++){float j=q+float(i)*2.4;R+=texture(uRefl,clamp(s+vec2(cos(j),sin(j)*2.2)*bl*(.35+.3*float(i)),.002,.998)).rgb*.2;}}float f=mix(.10,1.,pow(1.-max(dot(vec3(0,1,0),v),0.),3.2));gEmi+=pow(R,vec3(2.2))*1.25*f*k;a*=1.-.55*f*k;}
  else if(ax)n=normalize(n-T*g.x-B*g.y);
  o=vec4(shade(a,n,w,ao,em,gl),m==6?.85:em);}`;

// měkčí stíny, lesk od svítidel
for (const k of ['staticF', 'dynF', 'chF']) SH[k] = SH[k]
  .replace('r+=texture(uDepth,c+vec3(-e,-e,0));', 'if(uSh>1.5){float q=hash(gl_FragCoord.xy)*6.283;mat2 M=mat2(cos(q),sin(q),-sin(q),cos(q))*(1.9/2048.);const vec2 K[9]=vec2[](vec2(0),vec2(.53,.19),vec2(-.31,.55),vec2(-.6,-.24),vec2(.2,-.62),vec2(.95,-.3),vec2(.42,.93),vec2(-.88,.47),vec2(-.35,-.95));for(int i=0;i<9;i++)r+=texture(uDepth,c+vec3(M*K[i],0.));return r/9.;}r+=texture(uDepth,c+vec3(-e,-e,0));')
  .replace('(.35+.65*max(dot(n,normalize(q)),0.));}', '(.35+.65*max(dot(n,normalize(q)),0.));gEmi+=uPC[i]*k*pow(max(dot(n,normalize(v+normalize(q))),0.),48.)*gloss*.22;}');
// kam patří záře: průhlednost obrazu slouží jako maska pro rozzáření
SH.dynF = SH.dynF.replace('col.a,.5),1.)', 'col.a,.5),clamp(col.a,0.,1.)*.8)');
SH.chF = SH.chF.replace('em,g*ao),1.);}', 'em,g*ao),clamp((s==6||s==13?.8:s==8?.35:0.)+dot(gEmi,vec3(.22)),0.,1.));}');
SKSH.f = SKSH.f.replace('/2.2)),1.);}', '/2.2)),clamp((em>0.?.8:0.)+dot(E,vec3(.4)),0.,1.));}');
SH.skyF = SH.skyF.replace('o=vec4(c,1.);}', 'o=vec4(c,clamp(pow(s,500.)*.9+pow(s,40.)*.12,0.,1.)*step(.05,dot(uSunC,vec3(1.))));}');
// částice zapisují záři zvlášť: čím víc přisvětlují, tím víc září
SH.glowF = `#version 300 es
precision highp float;in vec2 q;in vec4 col;out vec4 o;void main(){float d=dot(q,q);if(d>1.)discard;float k=1.-d;k*=k;o=vec4(0.,0.,0.,max(0.,max(col.r,max(col.g,col.b))-col.a)*k*.7);}`;
const FULLV = `#version 300 es
const vec2 P[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 u;void main(){u=P[gl_VertexID]*.5+.5;gl_Position=vec4(P[gl_VertexID],0.,1.);}`;
const POST = {
  // zastínění koutů z hloubky: poloha bodu se dopočítá zpátky, vzorky v okolí do 0,7 m
  ao: `#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform sampler2D uD;uniform vec4 uP;uniform vec2 uZ;uniform vec2 uR;
float lz(vec2 q){return uZ.y/(uZ.x-(texture(uD,q).r*2.-1.));}
vec3 ps(vec2 q){q=(floor(q*uR+.25)+.5)/uR;float z=lz(q);vec2 c=q*2.-1.;return vec3((c.x+uP.z)*z/uP.x,c.y*z/uP.y,-z);}
void main(){vec3 p=ps(u);float z=-p.z;if(z>40.){o=vec4(1.);return;}vec2 e=1./uR;vec3 l=ps(u-vec2(e.x,0)),r=ps(u+vec2(e.x,0)),b=ps(u-vec2(0,e.y)),t=ps(u+vec2(0,e.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p,n=normalize(cross(dx,dy));
 vec2 fc=gl_FragCoord.xy;float a=fract(52.9829189*fract(dot(fc,vec2(.06711056,.00583715))))*6.283,s=0.,R=.7,k=R*uP.y/z*.5;k=min(k,.22);
 for(int i=0;i<10;i++){float q=(float(i)+.5)/10.,g=a+float(i)*2.39996;vec2 d=vec2(cos(g)*uP.x/uP.y,sin(g))*k*sqrt(q);vec3 w=ps(u+d)-p;float h=length(w);s+=max(0.,dot(w,n)-.025-z*.003)/(h+.02)*smoothstep(R*1.6,R*.3,h);}
 float v=clamp(1.-s/10.*2.1,0.,1.);o=vec4(vec3(mix(v,1.,smoothstep(16.,40.,z))),1.);}`,
  aoC: `#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform sampler2D uA,uD;uniform vec2 uZ,uR;
float lz(vec2 q){return uZ.y/(uZ.x-(texture(uD,q).r*2.-1.));}
void main(){float z=lz(u),s=0.,w=0.;vec2 e=1./uR;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 q=u+(vec2(x,y)-.5)*e;float k=1./(1.+abs(lz(q)-z)*14./(.3+z*.05));s+=texture(uA,q).r*k;w+=k;}float a=s/w;o=vec4(mix(vec3(a),vec3(1.),.12*(1.-a)),1.);}`,
  bright: `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uR;void main(){vec3 s=vec3(0);for(int i=0;i<4;i++){vec4 c=texture(uA,u+(vec2(i&1,i>>1)-.5)/uR);float l=max(c.r,max(c.g,c.b));s+=c.rgb*(c.a+smoothstep(.93,1.,l)*.10);}o=vec4(s*.25,1.);}`,
  down: `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uR;void main(){vec2 e=1./uR;vec3 s=texture(uA,u).rgb*.25;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=texture(uA,u+d*e).rgb*.125;s+=texture(uA,u+(i<2?vec2(d.x*2.,0.):vec2(0.,(float(i)-2.5)*4.))*e).rgb*.0625;}o=vec4(s,1.);}`,
  up: `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uR;uniform float uK;void main(){vec2 e=1./uR;vec3 s=texture(uA,u).rgb*.25;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=texture(uA,u+d*e).rgb*.0625;s+=texture(uA,u+(i<2?vec2(d.x,0.):vec2(0.,float(i)*2.-5.))*e).rgb*.125;}o=vec4(s*uK,1.);}`,
  fin: `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA,uB;uniform vec4 uG;uniform vec4 uTn;uniform float uT;uniform vec2 uR;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 e=1./uR;vec3 c=texture(uA,u).rgb,s=(texture(uA,u+vec2(e.x,0)).rgb+texture(uA,u-vec2(e.x,0)).rgb+texture(uA,u+vec2(0,e.y)).rgb+texture(uA,u-vec2(0,e.y)).rgb)*.25;c=pow(clamp(c+(c-s)*.22,0.,1.),vec3(uTn.a));
 vec3 b=texture(uB,u).rgb*uG.x;c=1.-(1.-c)*exp(-b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uG.y);c=mix(c,c*c*(3.-2.*c),uG.z);c*=mix(vec3(1.),uTn.rgb,1.-smoothstep(.0,.75,l));
 vec2 q=u-.5;c*=1.-uG.w*smoothstep(.18,.62,dot(q,q)*1.35);c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014;o=vec4(c,1.);}`
};

class Obraz extends Renderer {
  constructor(cv) {
    super(cv); const gl = this.gl; this.level = 2; this.post = {}; for (const k in POST) this.post[k] = this.prog(FULLV, POST[k]); this.P.full = this.P.st; this.P.plain = this.prog(...PLAIN); this.P.glow = this.prog(SH.partV, SH.glowF); this.T = {}; this.size = '';
    this.black = this.tex(1, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    cv.addEventListener('webglcontextlost', () => { const t = store.get('gl', 0); store.set('gl', Date.now()); if (Date.now() - t > 60000) location.reload(); }); // výpadek grafické karty: hra se načte znovu, jinak by zůstala černá
  }
  tex(w, h, f, filt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f || gl.RGBA8, w, h); const q = filt || gl.LINEAR; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, q], [gl.TEXTURE_MAG_FILTER, q], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  target(w, h) { const gl = this.gl, t = this.tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  alloc(W, H) {
    const s = W + 'x' + H + 'x' + this.level; if (s === this.size) return; this.size = s; const gl = this.gl, T = this.T; gl.activeTexture(gl.TEXTURE4);
    for (const q of Object.values(T).flat()) { if (q.t) gl.deleteTexture(q.t); if (q.f) gl.deleteFramebuffer(q.f); for (const r of q.r || []) gl.deleteRenderbuffer(r); }
    const rb = (w, h, f, n) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); n ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); return r; };
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), f = gl.createFramebuffer(), c = rb(W, H, gl.RGBA8, n), d = rb(W, H, gl.DEPTH_COMPONENT24, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); T.ms = { f, r: [c, d] };
    const S = T.sc = this.target(W, H); if (this.level > 1) { S.d = this.tex(W, H, gl.DEPTH_COMPONENT24, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, S.d, 0); T.dep = { t: S.d }; T.ao = this.target(W >> 1 || 1, H >> 1 || 1); const R = T.rf = this.target(W >> 1 || 1, H >> 1 || 1), q = rb(R.w, R.h, gl.DEPTH_COMPONENT24); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, q); R.r = [q]; } else { delete T.dep; delete T.ao; delete T.rf; }
    T.bl = []; for (let i = 1; i <= 6; i++) T.bl.push(this.target(Math.max(2, W >> i), Math.max(2, H >> i))); gl.activeTexture(gl.TEXTURE0);
  }
  pass(k, to, tx, set) { // celoobrazovkový průchod
    const gl = this.gl, p = this.post[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); if (to) gl.viewport(0, 0, to.w, to.h); gl.useProgram(p.p); let i = 4; for (const n in tx) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx[n]); gl.uniform1i(p.u[n], i++); } set?.(p.u, gl); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  common(P, VP, eye, t) { super.common(P, VP, eye, t); const gl = this.gl, u = P.u, r = this.refl_ || [0, 0, 0]; if (u.uSh && this.shadows && this.level > 1) gl.uniform1f(u.uSh, 2); if (u.uQ) gl.uniform1f(u.uQ, this.level ? 1 : 0); if (u.uRefl) { gl.uniform1i(u.uRefl, 3); gl.uniform3fv(u.uRef, r); gl.uniform2f(u.uRes, this.cv.width, this.cv.height); } }
  sky(cam, P, t, flip) {
    const gl = this.gl, S = this.P.sky, e = this.env; gl.useProgram(S.p); const R = new Float32Array(cam.m); R[12] = R[13] = R[14] = 0; if (flip) for (const i of [1, 5, 9]) R[i] = -R[i];
    const iP = new Float32Array(16); iP[0] = 1 / P[0]; iP[5] = 1 / P[5]; iP[11] = 1 / P[14]; iP[14] = -1; iP[15] = P[10] / P[14]; gl.uniformMatrix4fv(S.u.uInv, false, M4.mul(R, iP)); gl.uniform3fv(S.u.uSun, e.sunN); gl.uniform3fv(S.u.uZen, e.zen); gl.uniform3fv(S.u.uHor, e.hor); gl.uniform3fv(S.u.uSunC, e.sunGlow); gl.uniform1f(S.u.uT, t); gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  scene(VP, eye, t) { const gl = this.gl; this.common(this.P.st, VP, eye, t); gl.bindVertexArray(this.world.vao); gl.drawArrays(gl.TRIANGLES, 0, this.world.n); this.actors(VP, eye, t); }
  actors(VP, eye, t) { this.common(this.P.dy, VP, eye, t); this.flushInst(this.P.dy); this.common(this.P.ch, VP, eye, t); this.flushMesh(this.P.ch); Skin.flush(false, VP, eye, t); }
  drawParts(VP, m) { // obraz a zvlášť maska záře
    if (!this.level) return super.drawParts(VP, m); const gl = this.gl; gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(this.pVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf); gl.bufferData(gl.ARRAY_BUFFER, this.pData.subarray(0, this.pN * 8), gl.DYNAMIC_DRAW);
    for (const p of [this.P.pa, this.P.glow]) { const g = p === this.P.glow; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3f(p.u.uR, m[0], m[1], m[2]); gl.uniform3f(p.u.uU, m[4], m[5], m[6]); if (g) { gl.colorMask(false, false, false, true); gl.blendFunc(gl.ONE, gl.ONE); } else gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pN); }
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // zrcadlový pohled pod podlahu; blízká rovina se položí přesně na podlahu, aby se nekreslilo nic pod ní
  mirror(cam, P, t, y0) {
    const gl = this.gl, F = this.T.rf, m = cam.m, W = new Float32Array(m); for (const i of [1, 5, 9]) W[i] = -W[i]; W[13] = 2 * y0 - m[13]; const V = M4.id(); // inverze: rotace zůstává ortonormální, stačí transpozice
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) V[i * 4 + j] = W[j * 4 + i]; for (let j = 0; j < 3; j++) V[12 + j] = -(V[j] * W[12] + V[4 + j] * W[13] + V[8 + j] * W[14]);
    const d = -y0 - .015, C = [W[1], W[5], W[9], W[13] + d], Q = new Float32Array(P), s = Math.sign, q = [(s(C[0]) + P[8]) / P[0], (s(C[1]) + P[9]) / P[5], -1, (1 + P[10]) / P[14]], k = 2 / (C[0] * q[0] + C[1] * q[1] + C[2] * q[2] + C[3] * q[3]); Q[2] = C[0] * k; Q[6] = C[1] * k; Q[10] = C[2] * k + 1; Q[14] = C[3] * k;
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); this.refl_ = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.black); gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.DEPTH_TEST); this.sky(cam, P, t, 1); gl.enable(gl.DEPTH_TEST); this.scene(M4.mul(Q, V), [W[12], W[13], W[14]], t);
  }
  frame(cam, t, drawWorld, drawView) {
    const gl = this.gl; this.P.st = this.level ? this.P.full : this.P.plain; if (!this.level) { this.refl_ = null; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.black); gl.activeTexture(gl.TEXTURE0); return super.frame(cam, t, drawWorld, drawView); }
    this.resize(); const W = this.cv.width, H = this.cv.height, e = this.env, G = e.grade || [.9, .95, .25, .35], T = this.T; gl.disable(gl.BLEND); this.alloc(W, H);
    const V = M4.rigidInv(cam.m), P = M4.persp(cam.fov, W / H, .06, 600); P[8] = -(cam.off || 0); const VP = this.VP = M4.mul(P, V), eye = [cam.m[12], cam.m[13], cam.m[14]];
    this.clearInst(); this.pN = 0; drawWorld(); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
    if (this.shadows) {
      gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      gl.useProgram(this.P.stD.p); gl.uniformMatrix4fv(this.P.stD.u.uVP, false, this.shadowVP); gl.bindVertexArray(this.world.vao); gl.drawArrays(gl.TRIANGLES, 0, this.world.cast);
      gl.useProgram(this.P.dyD.p); gl.uniformMatrix4fv(this.P.dyD.u.uVP, false, this.shadowVP); this.flushInst(this.P.dyD); this.flushMesh(this.P.dyD); Skin.flush(true, this.shadowVP); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.depth); const y0 = e.refl?.[2] || 0, mir = this.level > 1 && e.refl && eye[1] > y0 + .05; if (mir) this.mirror(cam, P, t, y0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mir ? T.rf.t : this.black); gl.activeTexture(gl.TEXTURE0); this.refl_ = mir ? [e.refl[0], e.refl[1], y0] : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); this.scene(VP, eye, t);
    if (this.level > 1) { // kouty: hloubka → zastínění → vynásobí scénu ještě před oblohou, dýmem a zbraní v ruce
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sc.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(this.emptyVao); const z = [-P[10], -P[14]];
      this.pass('ao', T.ao, { uD: T.sc.d }, (u, g) => { g.uniform4f(u.uP, P[0], P[5], P[8], 0); g.uniform2f(u.uZ, z[0], z[1]); g.uniform2f(u.uR, W, H); });
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); this.pass('aoC', { f: T.ms.f, w: W, h: H }, { uA: T.ao.t, uD: T.sc.d }, (u, g) => { g.uniform2f(u.uZ, z[0], z[1]); g.uniform2f(u.uR, T.ao.w, T.ao.h); }); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
    }
    this.sky(cam, P, t); if (this.pN) this.drawParts(VP, cam.m);
    if (drawView) { gl.clear(gl.DEPTH_BUFFER_BIT); this.clearInst(); this.pN = 0; const VP2 = M4.mul(M4.persp(1.02, W / H, .02, 20), V); drawView(); this.actors(VP2, eye, t); if (this.pN) this.drawParts(VP2, cam.m); }
    // složení: vyhlazený obraz → záře → ladění barev
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sc.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(this.emptyVao); const B = T.bl;
    this.pass('bright', B[0], { uA: T.sc.t }, (u, g) => g.uniform2f(u.uR, W / 2, H / 2)); for (let i = 1; i < B.length; i++) this.pass('down', B[i], { uA: B[i - 1].t }, (u, g) => g.uniform2f(u.uR, B[i - 1].w, B[i - 1].h));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) this.pass('up', B[i - 1], { uA: B[i].t }, (u, g) => { g.uniform2f(u.uR, B[i].w, B[i].h); g.uniform1f(u.uK, .85); }); gl.disable(gl.BLEND);
    gl.viewport(0, 0, W, H); this.pass('fin', null, { uA: T.sc.t, uB: B[0].t }, (u, g) => { g.uniform4fv(u.uG, G); g.uniform4f(u.uTn, ...(e.tint || [1, 1, 1]), 1 / (e.lift || 1)); g.uniform1f(u.uT, t % 10); g.uniform2f(u.uR, W, H); });
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); for (let i = 3; i < 7; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  }
  thumb(...a) { const l = this.level, r = this.refl_; this.level = 0; this.refl_ = null; this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); super.thumb(...a); this.level = l; this.refl_ = r; }
}

// Když počítač nestíhá, kvalita se sama sníží o stupeň. Jakmile si ji hráč vybere ručně, už se nemění.
const Plyn = { n: 0, t: 0, bad: 0, tick(ms) { if (!cfg.qa || cfg.q < 1 || document.hidden || G.mode !== 'play' || !G.ready || ms > 400) { this.n = this.t = 0; return; } this.t += ms; this.n++; if (this.t < 3000) return; const f = this.n / this.t * 1000; this.n = this.t = 0; this.bad = f < 42 ? this.bad + 1 : 0; if (this.bad >= 2) { this.bad = 0; cfg.q--; saveCfg(); $('o_q').value = cfg.q; setQ(); toast(tr('gfx.low')); } } };
const setQ = () => { R.scale = (Dotyk.on ? [.5, .72, .9] : [.6, 1, 1])[cfg.q] ?? 1; R.shadows = cfg.q > 0; R.level = cfg.q; };
