/** Shader code shared by the pool shell (seen dry) and the water (seen through refraction). */
export const POOL = /* glsl */ `
uniform vec2 uHalf;      // half width, half length
uniform vec2 uDeep;      // shallow, deep
uniform float uLevel;    // water level in pool space
uniform float uTime, uNight, uTileP, uConcrete, uLights, uStars, uCell, uVar, uSteps;
uniform vec3 uTA, uTB, uTC, uGrout, uLightCol, uSun, uSunCol, uAmb;
uniform sampler2D uCaustic, uSoil, uConc;

float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float floorY(float z){ return -mix(uDeep.y,uDeep.x,clamp((z+uHalf.y)/(2.*uHalf.y),0.,1.)); }
vec2 faceUv(vec3 p, vec3 n){ return abs(n.y)>.5?p.xz:(abs(n.x)>.5?p.zy:p.xy); }

vec3 tileColor(vec2 uv, float px, out float joint){
  vec2 g=uv/uCell; vec2 id=floor(g); vec2 f=fract(g);
  float a=h21(id+3.1), b=h21(id*1.7+9.2);
  vec3 c=mix(uTA,uTB,a); c=mix(c,uTC,step(.8,b)*.75);
  c*=1.+(h21(id*2.3+1.)-.5)*uVar;
  float w=.045, aa=px/uCell;
  vec2 e=smoothstep(vec2(w-aa),vec2(w+aa),min(f,1.-f)+aa*.25);
  joint=mix(1.,e.x*e.y,smoothstep(.75,.12,aa));
  c=mix(mix(mix(mix(uTA,uTB,.5),uTC,.15),uGrout,.12),c,smoothstep(1.2,.25,aa));
  return mix(uGrout,c,joint);
}
/* What the wall or floor looks like at a point: soil, then concrete, then tile. */
vec3 surfaceAlbedo(vec3 p, vec3 n, float px){
  vec2 uv=faceUv(p,n);
  vec3 c=texture2D(uConc,uv*.35).rgb*.78;
  if(uTileP>0.){
    float j; vec3 t=tileColor(uv,px,j);
    vec2 sheet=floor(uv/.32);
    float order=h21(sheet+n.xz*7.)*.32+ (abs(n.y)>.5 ? .55+.13*(p.z/uHalf.y) : .32*(1.+p.y/uDeep.y)+.12);
    c=mix(c,t,step(order,uTileP*1.12));
  }
  return c;
}
float causticAt(vec3 p){
  vec2 q=(p.xz+uSun.xz/max(.3,uSun.y)*p.y*.7);
  float a=texture2D(uCaustic,q*.23+vec2(uTime*.018,uTime*.012)).r, b=texture2D(uCaustic,q*.27+vec2(-uTime*.016,uTime*.021)+.37).r;
  return min(a,b);
}
float corner(vec3 p, vec3 n){
  float dx=uHalf.x-abs(p.x), dz=uHalf.y-abs(p.z), dy=p.y-floorY(p.z);
  vec3 d=vec3(dx,dy,dz)+abs(n)*9.;
  vec3 o=1.-exp(-d*vec3(3.2,2.6,3.2));
  return .55+.45*o.x*o.y*o.z;
}
vec3 lampLight(vec3 p, vec3 n){
  vec3 s=vec3(0.);
  for(int i=0;i<3;i++){
    vec3 L=vec3(uHalf.x*.96,-.55,(float(i)-1.)*uHalf.y*.66)-p;
    float d2=dot(L,L); vec3 ld=L/sqrt(d2);
    s+=uLightCol*(max(dot(n,ld),0.)*.85+.22)/(1.+d2*.17);
    vec3 M=vec3(-uHalf.x*.96,-.55,(float(i)-1.)*uHalf.y*.66)-p; d2=dot(M,M);
    s+=uLightCol*(max(dot(n,M/sqrt(d2)),0.)*.5+.16)/(1.+d2*.17);
  }
  return s*uLights;
}
/* Lit wall or floor. wet = how far under water the point is (0 when dry). */
vec3 surfaceLit(vec3 p, vec3 n, float px, float extra){
  vec3 a=surfaceAlbedo(p,n,px); float ao=corner(p,n); float wet=step(p.y,uLevel);
  float ndl=max(dot(n,uSun),0.);
  float shade=1.;
  if(wet<.5||uLevel<-1e3){ vec3 q=p+uSun*((0.-p.y)/max(uSun.y,.05)); shade=smoothstep(.06,-.06,max(abs(q.x)-uHalf.x,abs(q.z)-uHalf.y)); }
  else ndl=ndl*.55+.4*step(.5,n.y)+.12;
  float ca=wet>.5?(.5+extra*1.4+causticAt(p)*3.8*smoothstep(0.,.5,uLevel-p.y+.25)):1.;
  vec3 col=a*(uAmb*ao+uSunCol*ndl*shade*ca*ao);
  col+=a*lampLight(p,n)*ao;
  if(uStars>0.&&n.y>.5){ vec2 g=p.xz/.42, id=floor(g); vec2 o=vec2(h21(id),h21(id+7.))*.7+.15; float d=length(fract(g)-o)*.42;
    float tw=.55+.45*sin(uTime*(.6+h21(id+2.)*1.6)+h21(id+4.)*6.3);
    col+=mix(vec3(.75,.95,1.),vec3(.2,.9,1.),h21(id+5.))*uStars*uNight*tw*(smoothstep(.022+px,.0,d)*3.2+.05*exp(-d*14.)); }
  return col;
}`;

export const SHELL_V = /* glsl */ `varying vec3 vP; varying vec3 vN; varying vec3 vW;
uniform vec2 uHalf; uniform vec2 uDeep;
void main(){ vec3 p=position; vN=normal; if(p.y<-.5) p.y=-mix(uDeep.y,uDeep.x,(p.z+.5)); else p.y=0.;
 p.x*=2.*uHalf.x; p.z*=2.*uHalf.y; vP=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const SHELL_F = /* glsl */ `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vW; ${POOL}
void main(){
  float rise=-uDeep.y+uDeep.y*uConcrete*1.02+.05*sin(vP.x*3.+vP.z*2.3)*step(uConcrete,.98);
  if(abs(vN.y)<.5&&vP.y>rise) discard; if(uConcrete<=0.) discard;
  float px=length(fwidth(faceUv(vP,vN)))*.7;
  vec3 c=surfaceLit(vP,vN,px,0.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const WATER_V = /* glsl */ `varying vec3 vP; varying vec4 vR; varying vec3 vW; uniform mat4 uReflM; uniform vec2 uHalf; uniform float uLevel, uLip;
void main(){ vec3 p=vec3(position.x*2.*(uHalf.x+uLip),uLevel,position.z*2.*(uHalf.y+uLip)); vP=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vR=uReflM*w; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const WATER_F = /* glsl */ `precision highp float; varying vec3 vP; varying vec4 vR; varying vec3 vW; ${POOL}
uniform sampler2D uRefl, uSim, uWaves; uniform vec3 uCam; uniform float uRipple, uReflOn, uLip; uniform vec3 uHorizon, uZenith; uniform vec4 uFoam; uniform vec2 uSimPx;
uniform vec4 uStep[3];
float hgt(vec2 uv){ return texture2D(uSim,uv).r; }
void main(){
  vec3 V=normalize(vP-uCam);
  float dist=length(vP-uCam);
  vec2 q=vP.xz;
  vec2 w1=texture2D(uWaves,q*.16+vec2(uTime*.013,uTime*.017)).rg-.5, w2=texture2D(uWaves,q*.41+vec2(-uTime*.026,uTime*.015)).rg-.5;
  vec2 g=(w1*.16+w2*.09)*uRipple;
  float lap=0.;
  #ifndef BUBBLES
    vec2 suv=clamp(q/(2.*uHalf)+.5,0.,1.); float h0=hgt(suv),hx=hgt(suv+vec2(uSimPx.x,0.)),hz=hgt(suv+vec2(0.,uSimPx.y)),hX=hgt(suv-vec2(uSimPx.x,0.)),hZ=hgt(suv-vec2(0.,uSimPx.y));
    g+=vec2(hX-hx,hZ-hz)*1.5; lap=clamp((h0*4.-hx-hz-hX-hZ)*7.,-1.,1.);
  #else
    vec2 b1=texture2D(uWaves,q*1.1+vec2(uTime*.23,-uTime*.19)).rg-.5,b2=texture2D(uWaves,q*1.7+vec2(-uTime*.31,uTime*.27)).rg-.5; g+=(b1+b2)*.75;
  #endif
  g*=mix(1.,.45,smoothstep(8.,40.,dist));
  vec3 N=normalize(vec3(g.x,1.,g.y));
  float cosi=max(dot(-V,N),.02);
  float F=.02+.98*pow(1.-cosi,5.); F=min(F,.86);
  /* below */
  vec3 T=refract(V,N,.752); T=normalize(vec3(T.x,min(T.y,-.05),T.z));
  vec3 O=vec3(clamp(vP.x,-uHalf.x+.002,uHalf.x-.002),vP.y,clamp(vP.z,-uHalf.y+.002,uHalf.y-.002));
  vec2 sT=vec2(T.x<0.?-1.:1.,T.z<0.?-1.:1.); float tx=(sT.x*uHalf.x-O.x)/(sT.x*max(abs(T.x),1e-4)), tz=(sT.y*uHalf.y-O.z)/(sT.y*max(abs(T.z),1e-4));
  float k=(uDeep.y-uDeep.x)/(2.*uHalf.y);
  float ty=(-mix(uDeep.y,uDeep.x,(O.z+uHalf.y)/(2.*uHalf.y))-O.y)/min(T.y-k*T.z,-1e-3);
  float t=ty; vec3 n=vec3(0.,1.,0.);
  if(tx<t){t=tx;n=vec3(-sT.x,0.,0.);} if(tz<t){t=tz;n=vec3(0.,0.,-sT.y);}
  #ifndef BUBBLES
  if(uSteps>0.) for(int i=0;i<3;i++){ vec4 s=uStep[i]; vec3 lo=vec3(-uHalf.x,-9.,s.x),hi=vec3(s.y,s.z,uHalf.y);
    vec3 a=(lo-O)/T,b=(hi-O)/T; vec3 mn=min(a,b),mx=max(a,b); float tn=max(mn.x,max(mn.y,mn.z)),tf=min(mx.x,min(mx.y,mx.z));
    if(tn>0.&&tn<tf&&tn<t){ t=tn; n=tn==mn.y?vec3(0.,1.,0.):(tn==mn.x?vec3(1.,0.,0.):vec3(0.,0.,-1.)); } }
  #endif
  vec3 Q=O+T*t;
  float px=max(length(fwidth(vP.xz))*(.75+.4*t),.002);
  vec3 bed=surfaceLit(Q,n,px,lap);
  float path=t+max(uLevel-Q.y,0.)*.6;
  vec3 ab=exp(-path*vec3(.36,.052,.034));
  float day=dot(uAmb+uSunCol*.35,vec3(.333));
  vec3 glow=uLightCol*uLights*.34;
  vec3 scatter=vec3(.012,.30,.38)*day*.55+glow*vec3(.18,.72,.85);
  vec3 below=bed*ab+scatter*(1.-exp(-path*.17));
  /* above */
  vec3 R=reflect(V,N); R.y=abs(R.y);
  vec3 sky=mix(uHorizon,uZenith,smoothstep(.0,.65,R.y));
  vec3 refl=sky;
  if(uReflOn>.5){ vec2 r=vR.xy/vR.w+N.xz*vec2(.55,.32)*(1.-.5*smoothstep(4.,30.,dist)); refl=texture2D(uRefl,clamp(r,.002,.998)).rgb; }
  #ifndef BUBBLES
  if(uLevel<-.05){ vec2 sR=vec2(R.x<0.?-1.:1.,R.z<0.?-1.:1.); float rx=(sR.x*uHalf.x-O.x)/(sR.x*max(abs(R.x),1e-4)), rz=(sR.y*uHalf.y-O.z)/(sR.y*max(abs(R.z),1e-4)); float rt=min(rx,rz); vec3 W=O+R*rt;
    if(W.y<0.) refl=surfaceLit(W,rx<rz?vec3(-sR.x,0.,0.):vec3(0.,0.,-sR.y),px,0.); }
  #endif
  vec3 H=normalize(uSun-V); float sp=pow(max(dot(N,H),0.),420.)*9.+pow(max(dot(N,H),0.),60.)*.12;
  vec3 col=mix(below,refl,F)+uSunCol*sp*(1.-uNight*.7);
  float foam=0.;
  #ifndef BUBBLES
  if(uFoam.w>0.){ vec2 d=(q-uFoam.xy)/vec2(.42,uFoam.z); float m=1.-smoothstep(.35,1.25,length(max(abs(d)-vec2(.0,.6),0.))); foam=m*uFoam.w*smoothstep(.35,.75,texture2D(uCaustic,q*1.3+vec2(uTime*.25,uTime*.05)).r+m*.42); }
  #else
  foam=smoothstep(.42,.8,texture2D(uCaustic,q*1.5+vec2(uTime*.11,-uTime*.08)).r+texture2D(uCaustic,q*2.3-vec2(uTime*.09,uTime*.12)).r*.6)*.5;
  #endif
  col=mix(col,(uAmb*1.1+uSunCol*.35+glow*1.3)*vec3(.95,1.,1.),clamp(foam,0.,.9));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const FULL_V = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const SIM_F = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D uPrev; uniform vec2 uPx, uSize; uniform vec4 uDrop; uniform float uDamp;
void main(){ vec4 s=texture2D(uPrev,vUv);
  vec2 cell=uSize*uPx; vec2 iv=1./(cell*cell); iv/=(iv.x+iv.y)*2.;
  float avg=(texture2D(uPrev,vUv+vec2(uPx.x,0.)).r+texture2D(uPrev,vUv-vec2(uPx.x,0.)).r)*iv.x+(texture2D(uPrev,vUv+vec2(0.,uPx.y)).r+texture2D(uPrev,vUv-vec2(0.,uPx.y)).r)*iv.y;
  float v=(s.g+(avg-s.r)*1.55)*uDamp; float h=(s.r+v)*.9993;
  float d=length((vUv-.5)*uSize-uDrop.xy)/max(uDrop.z,.001); if(uDrop.w!=0.&&d<1.) h+=uDrop.w*(.5+.5*cos(d*3.14159));
  gl_FragColor=vec4(clamp(h,-1.,1.),clamp(v,-1.,1.),0.,1.); }`;
/* A tileable caustic net, drawn once. */
export const CAUSTIC_F = /* glsl */ `precision highp float; varying vec2 vUv;
void main(){ vec2 p=vUv*6.28318-250.; vec2 i=p; float c=1.; float t=3.7;
  for(int n=0;n<5;n++){ float a=t*(1.-3.5/float(n+1)); i=p+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x)); c+=1./length(vec2(p.x/(sin(i.x+a)/.005),p.y/(cos(i.y+a)/.005))); }
  c/=5.; c=1.17-pow(c,1.4); gl_FragColor=vec4(vec3(clamp(pow(abs(c),7.),0.,1.)),1.); }`;
