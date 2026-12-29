// Kreslení Holo skinů: jedna souvislá síť ohýbaná kostmi, vlastní materiály a srst.
// Sítě se počítají předem nástrojem tools/holo.js a stahují se, až když je někdo potřebuje.
'use strict';
const NB = 34; // kostí v shaderu
const SKIN_V = `uniform mat4 uVP,uB[${NB}];layout(location=0)in vec3 p;layout(location=1)in vec2 mo;layout(location=2)in vec4 nc;layout(location=3)in vec4 col;layout(location=4)in uvec4 bi;layout(location=5)in vec4 bw;
mat4 skin(){return uB[bi.x]*bw.x+uB[bi.y]*bw.y+uB[bi.z]*bw.z+uB[bi.w]*bw.w;}`;
const SKSH = {
  v: `#version 300 es
precision highp float;precision highp int;${SKIN_V}
uniform float uFur,uT;out vec3 w,lp,ln,r0,r1,r2;out vec4 c;out vec3 a;out float sh;
void main(){mat4 S=skin();vec3 q=p*2.4,n=normalize(nc.xyz);sh=0.;
 if(uFur>0.){sh=(float(gl_InstanceID)+1.)/uFur;float L=mo.y*.09;vec3 g=n+vec3(0.,-.55*sh,.25*sh)+.12*sin(vec3(q.y*40.+uT*1.7,q.z*37.,q.x*43.+uT*1.3));q+=normalize(g)*L*sh;}
 mat3 R=mat3(S);r0=R[0];r1=R[1];r2=R[2];lp=p*2.4;ln=n;c=col;a=vec3(floor(mo.x*255.+.5),uFur>0.?1.:uFur<0.?.45:mo.y,nc.w*.5+.5);vec4 P=S*vec4(q,1.);w=P.xyz;gl_Position=uVP*P;}`,
  d: `#version 300 es
precision highp float;precision highp int;${SKIN_V}
void main(){gl_Position=uVP*(skin()*vec4(p*2.4,1.));}`,
  f: `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;in vec3 w,lp,ln,r0,r1,r2;in vec4 c;in vec3 a;in float sh;uniform float uT,uEm,uFur,uPulse,uLift;uniform vec4 uTeam;uniform sampler2DArray uTex;out vec4 o;${LIGHT_GLSL}
vec4 tri(float l,float s,vec3 b,out vec3 g){vec4 x=texture(uTex,vec3(lp.zy*s,l)),y=texture(uTex,vec3(lp.xz*s,l)),z=texture(uTex,vec3(lp.xy*s,l));
 g=vec3(0.,x.y*2.-1.,x.x*2.-1.)*b.x+vec3(y.x*2.-1.,0.,y.y*2.-1.)*b.y+vec3(z.x*2.-1.,z.y*2.-1.,0.)*b.z;return x*b.x+y*b.y+z*b.z;}
float hair(float s,vec3 b,float q){return texture(uTex,vec3(lp.zy*s,7.),q).z*b.x+texture(uTex,vec3(lp.xz*s,7.),q).z*b.y+texture(uTex,vec3(lp.xy*s,7.),q).z*b.z;}
vec3 env(vec3 r,float ro){float h=r.y,s=mix(.06,.7,ro);vec3 k=mix(uGroundA*.8,uSkyA*1.25,smoothstep(-s,s,h));
 float a=atan(r.z,r.x),b=smoothstep(.55-s,.62,h)*(1.-smoothstep(.8,.86+s,h));k+=(uSkyA+uSunCol*.35)*b*(.55+.45*sin(a*3.))*1.5*(1.-.6*ro);k+=uSunCol*pow(max(dot(r,uSun),0.),mix(220.,8.,ro))*mix(2.2,.25,ro);return k;}
void main(){
 int m=int(a.x+.5);vec3 b=pow(abs(ln),vec3(5.));b/=b.x+b.y+b.z;vec3 g=vec3(0),n=normalize(ln),v=normalize(uEye-w);mat3 R=mat3(r0,r1,r2);
 vec3 al=c.rgb;if(uTeam.a>.5)al=mix(al,uTeam.rgb*(.55+.6*dot(al,vec3(.34))),c.a);al=pow(al,vec3(2.2));
 float ao=a.y,cv=a.z*2.-1.,ro=.8,me=0.,sheen=0.,sss=0.,em=0.,k=0.;vec3 E=vec3(0);vec4 t;
 if(uFur>0.&&m==22){t=tri(7.,4.6,b,g);if(hair(4.6,b,-3.5)<sh*.9)discard;float cl=vn(lp.xy*34.+lp.zy*27.);al=al*mix(.3,1.,sh)+vec3(.045,.05,.066)*sh*sh*(.35+.65*cl);ro=.6;k=.01;sheen=.4*sh;g*=.5;ao=mix(.35,1.,sh);}
 else if(uFur>0.){t=tri(7.,14.,b,g);if(t.z<sh*.93)discard;float cl=vn(lp.xy*60.+lp.zy*47.);al*=mix(.34,1.12,sh)*(.82+.36*cl);ro=.75;sheen=.5*sh;g*=.25;ao=mix(.5,1.,sh);}
 else if(m==1||m==22){t=tri(0.,11.,b,g);al*=.5+.6*t.z;g*=.8;ro=.95;sheen=.3;al*=.86+.22*vn(lp.xy*23.+lp.z*17.);}
 else if(m==2){t=tri(1.,13.,b,g);al*=.7+.4*t.z;g*=.5;ro=.55;sheen=.25;}
 else if(m==3){t=tri(2.,9.,b,g);al*=.75+.35*t.z;g*=.6;ro=.42+.2*(1.-t.z);}
 else if(m==4){t=tri(3.,5.,b,g);float e=smoothstep(.12,.5,cv+.42*(t.z-.5)+.25*(t.w-.5));float d=smoothstep(.55,.95,t.w)*(1.-ao*.6);al=mix(al*(.55+.6*t.w),vec3(.5,.49,.47),e);al=mix(al,vec3(.12,.045,.016),clamp(d+smoothstep(.1,-.35,cv)*.45,0.,.75));me=mix(.25,1.,e);ro=mix(.55,.28,e)+.2*d;g*=.55;}
 else if(m==5){t=tri(4.,14.,b,g);g*=.22;ro=.48;sss=1.;al*=.93+.1*t.z;}
 else if(m==6){em=1.;}
 else if(m==7){t=tri(6.,9.,b,g);al*=.35+.95*t.z;g*=1.1;ro=.5;sheen=.3;}
 else if(m==8){t=tri(3.,4.,b,g);al*=.78+.3*t.w;me=1.;ro=.2+.25*t.w;g*=.35;al=mix(al,al*.35,smoothstep(.0,-.4,cv)*.7);}
 else if(m==9){ro=.06;k=.06;}
 else if(m==10){t=tri(5.,3.2,b,g);vec4 u;vec3 g2;u=tri(4.,9.,b,g2);g=g*.75+g2*.45;al*=.42+.72*t.z;al=mix(al,vec3(.13,.02,.018),smoothstep(.62,.9,t.w)*.6);al=mix(al,al*.4,smoothstep(.05,-.4,cv)*.8);ro=.36+.25*u.z;sss=.45;}
 else if(m==11){float f=dot(normalize(R*n),v),h=f*1.3+lp.y*2.2+lp.x*1.1+uT*.06;vec3 q=.5+.5*cos(6.283*(h+vec3(0.,.33,.67)));al=mix(vec3(.5,.28,.85),q,.62)*.8;me=.9;ro=.18;E=q*al*.28;}
 else if(m==12){ro=.22;k=.05;al*=.95;}
 else if(m==13){t=tri(3.,4.,b,g);float e=smoothstep(.14,.55,cv+.3*(t.w-.5));al=mix(al*(.75+.5*t.w),vec3(.30,.32,.40),e*.6);al*=mix(1.,.45,smoothstep(.0,-.4,cv));me=mix(.72,1.,e);k=.03;ro=.2+.2*t.w-.05*e;g*=.3;}
 else if(m==17){t=tri(4.,9.,b,g);g*=.25;al=c.rgb*(.42+.38*t.w);k=.026;ro=.16+.12*t.w;float f=pow(1.-max(dot(normalize(R*ln),v),0.),3.);E=vec3(.10,.0,.0)*f;}
 else if(m==14){t=tri(4.,7.,b,g);g*=.5;al*=.7+.5*t.z;me=.25;k=.06;ro=.2+.15*t.w;float f=pow(1.-max(dot(normalize(R*ln),v),0.),2.5);E=al*(.10+.12*uPulse)+vec3(.24,.05,.6)*f*.35;}
 else if(m==15){t=tri(0.,30.,b,g);g*=.55;al*=.55+.6*t.z;al*=.86+.25*vn(lp.xy*11.+lp.z*9.);ro=.92;sheen=.55;}
 else if(m==16){t=tri(1.,21.,b,g);g*=.9;ro=.5;sheen=.4;float z=.55+.75*t.z;E=c.rgb*c.rgb*z*(.45+.55*mix(1.,uPulse,.8))*1.05;al*=.5;}
 else if(m==18){t=tri(5.,4.,b,g);vec4 u;vec3 g2;u=tri(2.,5.,b,g2);g=g*.35+g2*.08;float z=smoothstep(.5,.85,t.w);al*=(.72+.36*t.z)*(.95+.06*u.z);al=mix(al,vec3(.045,.03,.02),z*.75);al*=mix(1.,.5,smoothstep(.0,-.4,cv));k=.02;ro=.3+.3*(1.-t.z)+.2*z;}
 else if(m==19){t=tri(6.,2.6,b,g);vec4 u;vec3 g2;u=tri(5.,3.,b,g2);g=g*.8+g2*.3;al*=.5+.75*t.z;al=mix(al,al*.25,smoothstep(.72,.95,u.w)*.8);al=mix(al,al*1.35,smoothstep(.15,.6,cv)*.6);al*=mix(1.,.45,smoothstep(.0,-.4,cv));ro=.62+.2*(1.-t.z);k=.01;}
 else if(m==20){al*=c.a>.01?.9:.34;k=.03;ro=.09;sss=.4;ao=mix(.55,1.,ao);E=al*(c.a>.01?.5*uPulse+.25:.05);}
 else if(m==21){t=tri(2.,7.,b,g);vec4 u;vec3 g2;u=tri(5.,4.,b,g2);g=g*.22+g2*.35;al*=.3+.34*t.z;al*=mix(1.,.4,smoothstep(.0,-.4,cv));k=.012;ro=.19+.2*(1.-t.z)+.15*u.w;float f=1.-max(dot(normalize(R*ln),v),0.);E=(.5+.5*cos(6.283*(f*1.1+lp.y*.8+vec3(.55,.7,.85))))*vec3(.05,.07,.13)*pow(f,2.2);}
 else{ro=.6;}
 g-=n*dot(g,n);n=normalize(R*(n+g));if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
 float nv=max(dot(n,v),.001),d=dot(n,uSun),s=d>-.3?shadow(w,normalize(R*ln)):0.;if(uFur>0.)d=d*.6+.35;
 vec3 L=uSunCol*s*mix(vec3(max(d,0.)),vec3(max((d+.35)/1.35,0.),max((d+.12)/1.12,0.),max(d,0.)),sss);L+=mix(uGroundA,uSkyA,n.y*.5+.5)*ao;
 vec3 F0=mix(vec3(.04+k),al,me),h=normalize(v+uSun);float r4=ro*ro;r4*=r4;float nh=max(dot(n,h),0.),q=nh*nh*(r4-1.)+1.;vec3 S=F0*min(r4/(3.14*q*q),30.)*.25*max(d,0.)*s*uSunCol*(ro<.7?1.:.4);
 for(int i=0;i<4;i++){vec3 z=uPL[i].xyz-w;float rr=uPL[i].w,z2=max(0.,1.-dot(z,z)/(rr*rr+.001));z=normalize(z);L+=uPC[i]*z2*z2*(.35+.65*max(dot(n,z),0.));S+=F0*uPC[i]*z2*z2*pow(max(dot(n,normalize(v+z)),0.),mix(160.,8.,ro))*mix(2.,.15,ro);}
 float fr=pow(1.-nv,5.);vec3 fF=F0+(max(vec3(1.-ro),F0)-F0)*fr;L*=mix(.45,.86,ao);float ev=m>=20&&m<=22?1./(1.+(m==20?1.2:4.)*dot(uSkyA+uGroundA*.5,vec3(.33))):1.;/* černý skin zůstane černý i pod silným barevným světlem */L*=ev;vec3 C=al*(1.-me)*L+S+ev*env(reflect(-v,n),ro)*fF*mix(.35,1.,ao)*(me>.5?1.25:1.);
 C+=al*sheen*pow(1.-nv,3.)*(uSkyA+.4*uSunCol)*ao;C+=mix(vec3(.10,.07,.16),uSkyA*.5,.4)*pow(1.-nv,3.5)*ao*ev*(m==22?.16*sh:.8);
 if(em>0.)C=c.rgb*c.rgb*mix(1.,uPulse,step(.5,c.a))*1.2;C+=E;C=mix(C,al*3.,uEm);
 C=mix(C,uFog,1.-exp(-pow(length(uEye-w)*uFogD,1.6)));C=C*(2.51*C+.03)/(C*(2.43*C+.59)+.14);o=vec4(pow(clamp(C,0.,1.),vec3((m>=20&&m<=22?uLift:1.)/2.2)),1.);}`,
  // dlaždice materiálů spočítá grafická karta při prvním použití: xy sklon, z výška, w druhý vzor
  tv: `#version 300 es
const vec2 P[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 u;void main(){u=P[gl_VertexID]*.5+.5;gl_Position=vec4(P[gl_VertexID],0.,1.);}`,
  tf: `#version 300 es
precision highp float;in vec2 u;uniform int uL;out vec4 o;
float H(vec2 p,float s){p=fract((p+s*7.31)*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.);}
float N(vec2 p,vec2 f,float s){p*=f;vec2 i=floor(p),q=p-i;q=q*q*(3.-2.*q);
#define V(a) H(mod(i+a,f),s)
 return mix(mix(V(vec2(0)),V(vec2(1,0)),q.x),mix(V(vec2(0,1)),V(vec2(1,1)),q.x),q.y);}
float FB(vec2 p,vec2 f,float s){return N(p,f,s)*.5+N(p,f*2.,s+1.)*.25+N(p,f*4.,s+2.)*.15+N(p,f*8.,s+3.)*.1;}
vec2 W(vec2 p,float f,float s){p*=f;vec2 i=floor(p),q=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,f);vec2 r=g+.15+.7*vec2(H(c,s),H(c,s+5.))-q;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec2 h(vec2 p){
 if(uL==0){vec2 g=p*vec2(24.,32.);float x=fract(g.x),y=fract(g.y+abs(x-.5)*1.1);float a=1.-pow(abs(fract(g.x*2.)-.5)*2.,2.);float z=a*(.35+.65*sin(y*3.1416));return vec2(z*.8+.2*FB(p,vec2(40.),1.),FB(p,vec2(6.),2.));}
 if(uL==1){vec2 g=p*56.,i=floor(g),f=fract(g)-.5;float e=mod(i.x+i.y,2.);float a=e>.5?1.-f.x*f.x*3.2:1.-f.y*f.y*3.2;a*=e>.5?.7+.3*cos(f.y*3.14):.7+.3*cos(f.x*3.14);vec2 r=abs(fract(p*7.)-.5);a+=.45*smoothstep(.45,.49,max(r.x,r.y));return vec2(a*.62,FB(p,vec2(6.),3.));}
 if(uL==2){vec2 c=W(p+.02*N(p,vec2(8.),1.),26.,1.);return vec2(smoothstep(.02,.35,c.y-c.x)*.8+.2*N(p,vec2(90.),2.),c.x);}
 if(uL==3){float s=0.;for(int i=0;i<5;i++){float a=float(i);vec2 q=i%2==0?p:p.yx;q.x+=q.y*(a-2.);s=max(s,smoothstep(.86,.98,N(q,vec2(110.,3.+a),a+3.))*(.4+.6*N(p,vec2(6.),a)));}float b=FB(p,vec2(5.),9.);return vec2(.5+.12*N(p,vec2(70.),4.)-.5*s+.25*(b-.5),clamp(b*1.35-.12+.3*s,0.,1.));}
 if(uL==4){vec2 c=W(p,34.,2.);return vec2(.35+.65*smoothstep(.0,.55,c.x)*(.7+.3*N(p,vec2(12.),3.)),N(p,vec2(9.),4.));}
 if(uL==5){vec2 q=p+.05*vec2(N(p,vec2(5.),1.),N(p,vec2(5.),2.));float r=1.-abs(2.*FB(q,vec2(4.),3.)-1.),r2=1.-abs(2.*N(q,vec2(9.),6.)-1.);float f=FB(p,vec2(7.),5.);return vec2(clamp(f*.7+.5*pow(r2,7.),0.,1.),pow(r,9.)*1.0*smoothstep(.35,.6,N(p,vec2(3.),8.)));}
 if(uL==6){float s=N(p+vec2(.02*N(p,vec2(4.),2.),0.),vec2(80.,3.),1.)*.6+N(p,vec2(160.,5.),2.)*.4;return vec2(s,N(p,vec2(9.,2.),3.));}
 vec2 g=p*48.,i=floor(g);float a=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=vec2(x,y),c=mod(i+q,48.),r=q+.2+.6*vec2(H(c,1.),H(c,2.))-fract(g);a=max(a,(.35+.65*H(c,3.))*(1.-smoothstep(.12,.62,length(r))));}return vec2(a,0.);}
void main(){float e=1./512.;vec2 c=h(u);float x=h(fract(u+vec2(e,0.))).x-h(fract(u-vec2(e,0.))).x,y=h(fract(u+vec2(0.,e))).x-h(fract(u-vec2(0.,e))).x;o=vec4(clamp(vec2(-x,-y)*1.6,-1.,1.)*.5+.5,c);}`
};
const Skin = {
  m: {}, list: [],
  init() {
    const gl = R.gl, P = this.P = { v: R.prog(SKSH.v, SKSH.f), d: R.prog(SKSH.d, SH.depthF) }, tp = R.prog(SKSH.tv, SKSH.tf), t = this.tex = gl.createTexture(), fb = gl.createFramebuffer(), S = 512;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, S, S, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(tp.p); gl.bindVertexArray(R.emptyVao);
    for (let i = 0; i < 8; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i); gl.uniform1i(tp.u.uL, i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.deleteFramebuffer(fb); gl.deleteProgram(tp.p); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  },
  // null = ještě není stažený
  get(k) { const s = this.m[k]; if (s) return s.ok ? s : null; this.m[k] = { ok: false }; this.load(k); return null; },
  async load(k, n = 0) {
    try { const r = await fetch('holo-' + k + '.bin'); if (!r.ok) throw 0; this.add(k, await r.arrayBuffer()); } catch (e) { if (n < 5) setTimeout(() => this.load(k, n + 1), 1500 * 2 ** n); }
  },
  unpack(u, p) { // opak zabalení v tools/lib.js
    const n = p.nv, v = new Uint8Array(n * 24), I = new Uint32Array(p.ni), o = p.v; for (let c = 0; c < 3; c++) { let q = 0; const a = o + c * 2 * n, b = a + n; for (let i = 0; i < n; i++) { const z = u[a + i] | u[b + i] << 8; q = q + (z >> 1 ^ -(z & 1)) & 65535; v[i * 24 + c * 2] = q & 255; v[i * 24 + c * 2 + 1] = q >> 8; } }
    for (let c = 6; c < 24; c++) { let q = 0; const a = o + c * n; for (let i = 0; i < n; i++) { q = q + u[a + i] & 255; v[i * 24 + c] = q; } }
    let hi = 0, j = p.i; for (let i = 0; i < p.ni; i++) { let d = 0, s = 0, b; do { b = u[j++]; d |= (b & 127) << s; s += 7; } while (b & 128); I[i] = hi - d; if (!d) hi++; } return [v, I];
  },
  add(k, buf) {
    if (!this.P) this.init(); const gl = R.gl, hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl, s = { ok: true, L: [], bind: h.bind.map(b => Float32Array.from(b)) };
    s.inv = s.bind.map(b => { const l = 1 / (b[0] * b[0] + b[1] * b[1] + b[2] * b[2]), o = M4.rigidInv(b); for (let i = 0; i < 12; i++) if (i % 4 < 3) o[i] *= l; for (let j = 0; j < 3; j++) o[12 + j] *= l; return o; });
    for (const p of h.parts) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(), x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); const [vb, ix] = this.unpack(new Uint8Array(buf, at), p); gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 24, 0); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 24, 6); gl.vertexAttribPointer(2, 4, gl.BYTE, true, 24, 8); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 12); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 24, 16); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 24, 20);
      s.L.push({ vao, n: p.ni, fur: p.fur, lod: p.lod, arm: p.arm });
    }
    gl.bindVertexArray(null); this.m[k] = s; this.fresh?.(k);
  },
  // B = matice kostí ve světě; arm jen ruce (pohled z očí)
  draw(k, B, o) { const s = this.get(k); if (!s) return false; const b = new Float32Array(NB * 16); for (let i = 0; i < s.inv.length; i++) b.set(M4.mul(B[i] || B[0], s.inv[i]), i * 16); this.list.push({ s, b, em: 0, pulse: 1, lod: 0, ...o }); return true; },
  flush(depth, VP, eye, t) {
    if (!this.list.length) return; const gl = R.gl, P = depth ? this.P.d : this.P.v; if (depth) { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, VP); } else { R.common(P, VP, eye, t); gl.uniform1i(P.u.uTex, 1); gl.uniform1f(P.u.uLift, Math.max(1.12, (R.env?.lift || World.map?.env?.lift || 1) ** 1.9)); /* tmavé mapy se nakonec zesvětlují, černý skin by v nich zešedl */ gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.activeTexture(gl.TEXTURE0); }
    for (const q of this.list) {
      gl.uniformMatrix4fv(P.u.uB, false, q.b); if (!depth) { gl.uniform1f(P.u.uEm, q.em); gl.uniform1f(P.u.uPulse, q.pulse); gl.uniform4f(P.u.uTeam, ...(q.team || [0, 0, 0]), q.team ? 1 : 0); }
      const lod = depth ? 1 : q.lod; for (const l of q.s.L) {
        if (l.lod !== lod) continue; gl.bindVertexArray(l.vao); if (q.arm) { if (l.arm && !l.fur && !depth) { gl.uniform1f(P.u.uFur, 0); const [a, n] = l.arm[q.arm < 0 ? 0 : 1]; gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4); } continue; }
        if (depth) { gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_INT, 0); continue; } const N = l.fur ? lod ? 7 : 20 : 0; gl.uniform1f(P.u.uFur, l.fur ? -1 : 0); gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_INT, 0); if (N) { gl.uniform1f(P.u.uFur, N); gl.drawElementsInstanced(gl.TRIANGLES, l.n, gl.UNSIGNED_INT, 0, N); }
      }
    } gl.bindVertexArray(null);
  }
};
