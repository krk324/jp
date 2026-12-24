// The photographed room, the things in it that will not stay put, the places
// that have no walls, the city, and the grains. A last pass is the eye itself.
const head = `#version 300 es
precision highp float; precision highp int;
const float PI = 3.14159265, TAU = 6.2831853;
float sq(float x){ return x*x; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// An even roll of the dice for the i-th of anything.
float roll(float i,float k){ uint x=uint(i+.5)*747796405u+uint(k*97.)*2891336453u+1013904223u; x=((x>>((x>>28u)+4u))^x)*277803737u; x=(x>>22u)^x; return float(x>>8u)/16777216.; }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=rot(.5)*p*2.03+7.1; a*=.5; } return s; }
`;
export const quad = head + `
out vec2 v;
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p; gl_Position=vec4(p,1.,1.); }`;

/* 壁のない場所。 */
export const field = head + `
in vec2 v; out vec4 o;
uniform vec2 aspect; uniform vec3 top, low, glow; uniform vec4 lamp; uniform float time, cold;
void main(){
  vec2 p=v*aspect;
  vec3 c=mix(low,top,smoothstep(-1.,1.,v.y+.10*sin(v.x*1.7)));
  float d=length(p-lamp.xy);
  c+=glow*(exp(-sq(d/max(.001,lamp.z)))+lamp.w*exp(-d*1.6));
  // Nothing to see: only that the air itself is ringing.
  if(cold>.002) c+=cold*(.0085*sin(d*230.-time*31.)*exp(-d*.8)+.010*sin(p.y*410.+time*47.)*noise(p*3.+time*.2));
  o=vec4(max(c,0.),1.);
}`;

/* 部屋。 A photograph with depth in it, so that it can be leaned into. */
export const plate = head + `
in vec2 v; out vec4 o;
uniform sampler2D photo, depth;
uniform vec4 frame, inner; uniform vec2 mid, halfs, cam, chan, aspect; uniform vec3 tint;
uniform float dolly, vivid, blur, sun, cycle, nest, dive, expo, virt, siren, haze, time, show, sharp, sway;
void main(){
  vec2 n=(v-frame.zw)/frame.xy, e=abs(n)-1., w=fwidth(n);
  float inside=(1.-smoothstep(-w.x,w.x,e.x))*(1.-smoothstep(-w.y,w.y,e.y));
  if(inside*show<.002){
    // A lit screen in a dark place throws a little of itself around.
    if(frame.x>.999) discard;
    vec2 q=max(e,0.)*frame.xy*aspect; o=vec4(vec3(.20,.24,.25)*exp(-length(q)*7.)*.35*show,0.); return;
  }
  n+=sway*(.012*sin(n.yx*vec2(3.1,2.3)+vec2(time*.62,time*.47))+.006*sin(n.yx*vec2(7.3,6.1)-vec2(time*.8,-time*.66)));
  vec2 uv0=mid+vec2(n.x,-n.y)*halfs, uv=uv0;
  float near=0.;
  for(int i=0;i<5;i++){
    near=dot(texture(depth,clamp(uv,.002,.998)).rg,chan);
    uv=mid+(uv0-mid)*(1.-dolly*near)+cam*(near-.30);
  }
  float lod=sharp+blur;
  // Through the window there is the same room, and through its window, again.
  if(nest>.002){
    vec2 f=inner.xy/(1.-inner.z);
    float k=pow(inner.z,fract(dive));
    uv=f+(uv-f)*k; lod+=log2(k);
    float deep=0.;
    for(int i=0;i<5;i++){
      vec2 q=(uv-inner.xy)/inner.z;
      if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) break;
      float in1=i==0?nest:1.;
      if(in1<.999&&hash(floor(gl_FragCoord.xy/2.))>in1) break;
      uv=q; lod-=log2(inner.z); deep+=1.;
    }
  }
  vec2 u=clamp(uv,.002,.998);
  vec3 c=textureLod(photo,u,max(0.,lod)).rgb;
  float g=dot(c,vec3(.24,.66,.10));
  c=mix(vec3(g),c,1.+vivid);
  // Mornings and nights go over the floor, one after another.
  if(cycle>.002){
    float h=sin(sun*TAU), day=smoothstep(-.25,.55,h), low=exp(-sq((h-.12)*3.2));
    vec3 light=mix(vec3(.20,.27,.47),vec3(1.06,1.04,.98),day)+low*vec3(.34,.10,-.10);
    float bright=smoothstep(.35,.9,g);
    vec3 lit=c*light*(1.+.25*bright*day)+(1.-day)*vec3(.004,.006,.014);
    if(u.y>.735){
      float t=(u.y-.735)/.265, x=(u.x-.5)/(.62+t)+(fract(sun)-.25)*1.8*(1.-t*.3);
      float bar=smoothstep(.02,.06,abs(fract(x*2.4)-.5))*smoothstep(.30,.26,abs(fract(x*2.4)-.5));
      lit+=c*bar*day*vec3(.62,.46,.24)*(1.-t*.7);
    }
    c=mix(c,lit,cycle);
  }
  c*=tint*expo;
  c+=siren*vec3(.95,.07,.05)*(.06+.34*g)*(.35+.65*smoothstep(1.,.2,abs(u.x-.5-.3*sin(time*4.2))));
  // Morning light where the title stands.
  float side=aspect.x>aspect.y*1.02?smoothstep(.34,-.72,v.x+.10*sin(v.y*2.+1.)):smoothstep(-.88,.12,v.y);
  c=mix(c,vec3(.952,.945,.925),haze*side*.95);
  // 戻ってきた世界。 In places the picture forgets to be a room.
  if(virt>.002){
    vec2 cell=vec2(.75,1.)*150.; vec2 q=uv*cell, id=floor(q), f=fract(q)-.5;
    float patch2=noise(uv*vec2(5.,6.5)+vec2(time*.07,-time*.05))*.72+.28*noise(uv*17.+time*.12);
    float gone=smoothstep(1.-virt*.95,1.06-virt*.95,patch2+.10*hash(id));
    vec3 s=textureLod(photo,clamp((id+.5)/cell,.002,.998),max(lod,2.4)).rgb;
    float l=dot(s,vec3(.3,.6,.1)), r=.10+.40*sqrt(l), px=length(fwidth(q))*.6;
    vec3 dots=s*1.25*(1.-smoothstep(r-px,r+px,length(f)))+vec3(.012,.014,.020);
    float seam=smoothstep(.0,.5,gone)*smoothstep(1.,.5,gone);
    c=mix(c,dots,gone)+seam*vec3(.18,.22,.24);
  }
  float a=inside*show;
  o=vec4(max(c,0.)*a,a);
}`;

/* 動くもの。 Chair, cushion, cup: the same ones, never in quite the same place. */
export const things = head + `
uniform vec4 frame, spot, cut, clip; uniform vec2 mid, halfs, cam; uniform float flip, near, dolly;
out vec2 t; out vec2 q;
void main(){
  int i=gl_VertexID%6; vec2 c=vec2(i==1||i==2||i==4?1.:0.,i==2||i==4||i==5?1.:0.);
  t=c; q=spot.xy+c*spot.zw;
  vec2 at=q-cam*(near-.30); at=mid+(at-mid)/(1.-dolly*near);
  vec2 n=(at-mid)/halfs*vec2(1.,-1.);
  gl_Position=vec4(n*frame.xy+frame.zw,.9,1.);
}`;
export const thingInk = head + `
in vec2 t, q; out vec4 o;
uniform sampler2D atlas; uniform vec4 cut, clip; uniform vec3 tint; uniform float flip, mode, show, expo, blur, haze, day, band;
void main(){
  if(q.x<clip.x||q.x>clip.z||q.y<clip.y||q.y>clip.w) discard;
  if(band>.5&&q.y>.5715&&q.y<.5895) discard;
  if(mode>.5){
    vec2 p=(t-.5)*2.; float a=exp(-dot(p,p)*2.6)*.62*show; o=vec4(0.,0.,0.,a*(1.-haze)); return;
  }
  vec2 u=t; if(flip>.5) u.x=1.-u.x;
  vec4 c=textureLod(atlas,cut.xy+u*cut.zw,blur);
  c.rgb*=tint*expo*day; c.rgb=mix(c.rgb,vec3(.952,.945,.925),haze);
  float a=c.a*show; o=vec4(c.rgb*a,a);
}`;

/* 別の世界。 Ridge behind ridge, like the ones on the wall of the room. */
export const land = head + `
in vec2 v; out vec4 o; uniform vec2 aspect; uniform float which, time, show, age;
void main(){
  vec2 p=v*aspect; float k=which;
  vec3 a[6]=vec3[6](vec3(.96,.74,.50),vec3(.62,.80,.90),vec3(.72,.58,.80),vec3(.92,.88,.74),vec3(.44,.68,.62),vec3(.90,.55,.46));
  vec3 b[6]=vec3[6](vec3(.40,.22,.34),vec3(.10,.24,.40),vec3(.12,.08,.26),vec3(.46,.42,.36),vec3(.04,.14,.18),vec3(.20,.06,.14));
  int i=int(mod(k,6.)); vec3 hi=a[i], lo=b[i];
  vec2 s=vec2(-.55+1.1*roll(k,3.),.34+.30*sin(age*1.7+k));
  float d=length(p-s), r=.10+.16*roll(k,7.);
  vec3 c=mix(hi*.86,lo*.75+.10*hi,smoothstep(-.15,1.1,v.y));
  c+=(hi+.35)*(.55*exp(-d*3.2)+.75*smoothstep(r+.006,r-.006,d));
  for(int j=0;j<6;j++){
    float f=float(j), z=f/5.;
    float y=.16-.21*f+(.20-.02*f)*(fbm(vec2(p.x*(.8+.34*f)+k*13.1+f*4.7+age*(.03+.05*z),k*2.+f))*2.-1.);
    float m=smoothstep(.004,-.004,p.y-y);
    vec3 q=mix(mix(hi,lo,.25),lo*.32,z)+.10*hi*exp(-max(0.,y-p.y)*9.);
    c=mix(c,mix(q,hi,.40*(1.-z)*smoothstep(0.,-.5,p.y-y)),m);
  }
  o=vec4(c*show,show);
}`;

/* 岩。 Only touched, never seen: the light goes where the attention goes. */
export const rock = head + `
in vec2 v; out vec4 o; uniform vec2 aspect, gaze; uniform float time, melt, show;
float high(vec2 p){
  float rough=1.-melt, s=0., a=.55; vec2 q=p*1.25+3.; q+=.35*vec2(fbm(q*.8),fbm(q*.8+9.));
  for(int i=0;i<7;i++){
    float n=noise(q), r=1.-abs(n*2.-1.); float keep=i==0?1.:pow(rough,.45+.55*float(i));
    s+=a*mix(n,r*r,rough*.85)*keep; q=rot(.7)*q*2.07+3.3; a*=.52;
  }
  return s;
}
void main(){
  vec2 p=v*aspect; float e=.0035, h=high(p);
  vec3 n=normalize(vec3(h-high(p+vec2(e,0.)),h-high(p+vec2(0.,e)),e*mix(1.15,2.6,melt)));
  vec2 at=vec2(.62*sin(time*.23),.38*sin(time*.31+1.))+gaze*vec2(.35,.25);
  vec3 l=normalize(vec3(at-p,mix(.20,.62,melt)));
  float d=length(p-at), lit=max(0.,dot(n,l)), fall=exp(-d*mix(2.1,.85,melt));
  vec3 stone=mix(vec3(.50,.54,.60),vec3(1.,.63,.36),melt);
  vec3 c=stone*lit*fall*(.42+.95*h)*mix(1.05,1.0,melt);
  c+=pow(max(0.,dot(reflect(-l,n),vec3(0.,0.,1.))),18.)*fall*mix(.22,.05,melt)*stone;
  c+=melt*vec3(.30,.13,.055)*(.35+.65*exp(-d*.9));
  o=vec4(c*show,show);
}`;

/* 完璧な世界。 Every tower the same height, every window lit. */
export const city = head + `
uniform vec2 lens; uniform vec3 eye; uniform vec2 look; uniform float close, time;
out vec3 q, n, size; out float far;
void main(){
  int f=(gl_VertexID/6)%6, i=gl_VertexID%6;
  vec2 c=vec2(i==1||i==2||i==4?1.:-1.,i==2||i==4||i==5?1.:-1.);
  vec3 p=vec3(c,1.); float s=f%2==0?1.:-1.; p.z*=s; p.x*=s;
  n=vec3(0.,0.,s);
  if(f/2==1){ p=p.zyx*vec3(1.,1.,-1.); n=vec3(s,0.,0.); } else if(f/2==2){ p=p.xzy*vec3(1.,1.,-1.); n=vec3(0.,s,0.); }
  int k=gl_InstanceID; float up=k>=1152?-1.:1.; k%=1152;
  float col=float(k%24)-11.5, row=float(k/24);
  float z=mod(row*2.-eye.z,96.)+eye.z-3.;
  // A little way off the road the towers are taller, and in the end they are walls.
  float h=1.1+.62*abs(col)*step(1.,abs(col))*.55+close*7.*smoothstep(3.2,0.,abs(col));
  vec3 half2=vec3(.62,min(h,5.02),.62);
  size=half2;
  q=p*half2;
  vec3 w=vec3(col*2.*(1.-.22*close*step(abs(col),.6)),up*(-5.+half2.y),z)+q*vec3(1.,up,1.); n.y*=up;
  w-=eye; w.xz=rot(look.x)*w.xz; w.yz=rot(look.y)*w.yz;
  far=length(w);
  gl_Position=vec4(w.xy*lens*1.25,(w.z*1.002-.1),w.z);
}`;
export const cityInk = head + `
in vec3 q, n, size; in float far; out vec4 o; uniform float time, warm, show; uniform vec3 fog;
void main(){
  vec3 a=abs(n); vec2 u=a.x>.5?q.zy:a.y>.5?q.xz:q.xy; vec2 s=a.x>.5?size.zy:a.y>.5?size.xz:size.xy;
  vec2 w=fwidth(u);
  float light=.60+.30*n.y-.16*a.x+.10*max(0.,-n.z);
  vec3 c=vec3(.80,.85,.90)*light;
  if(a.y<.5){
    vec2 g=vec2(u.x+s.x,u.y+s.y)/vec2(.155,.21), f=abs(fract(g)-.5), gw=fwidth(g);
    float pane=(1.-smoothstep(.30-gw.x,.30+gw.x,f.x))*(1.-smoothstep(.34-gw.y,.34+gw.y,f.y));
    float fade=1.-smoothstep(.35,1.1,max(gw.x,gw.y));
    // They all breathe at once. Nobody is out of step.
    float on=.72+.28*sin(time*1.1-far*.05);
    c=mix(c,mix(vec3(.36,.48,.58),vec3(.90,.97,1.05),on),mix(.42,pane,fade)*.88);
  }
  vec2 e=(s-abs(u))/w; c=mix(c,vec3(1.),(1.-smoothstep(.4,1.8,min(e.x,e.y)))*.7*exp(-far*.05));
  c=mix(c,c*vec3(1.12,.86,.66),warm);
  c=mix(fog,c,exp(-sq(far*.040)));
  o=vec4(c*show,show);
}`;

/* 粒。 */
export const grains = head + `
layout(location=0) in vec4 seed;
layout(location=1) in vec4 room;
layout(location=2) in vec4 sitP; layout(location=3) in vec3 sitN;
layout(location=4) in vec4 standP; layout(location=5) in vec3 standN;
layout(location=6) in vec4 holdP; layout(location=7) in vec3 holdN;
layout(location=8) in vec4 word;
layout(location=9) in vec4 speech;
uniform ivec2 form, most; uniform float turn;
uniform vec2 lens, res, mid, halfs, cam, gaze; uniform vec4 frame, spread4;
uniform float time, flow, density, breath, beat, tall, dolly, day;
uniform float numb, hushed, falling, arrive, push, taut, crumble, shout, warmth, join, birth, burden, release, tune, clear2;
uniform vec4 who[4]; uniform vec4 how[4]; uniform vec3 selfAt; uniform float kin;
out vec4 ink; out float solid; flat out float soft;
struct Grain { vec3 at; float size; vec3 c; float a; float cover; };
const Grain none=Grain(vec3(0.,0.,1.),0.,vec3(1.),0.,0.);
vec3 through(vec3 q,float f){ if(q.z<.04) return vec3(9.,9.,1.); return vec3(q.xy*lens*f/q.z,clamp(q.z/70.,0.,1.)*1.98-.99); }
float scaleAt(float z,float f){ return f*lens.y*res.y*.5/max(z,.04); }
float unit(){ return density*res.y/900.; }
vec3 ball(vec2 u){ float z=u.x*2.-1., a=u.y*TAU; return vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z); }

/* 皮膚。 He lies on his back and is seen from above. What goes, goes from the feet. */
Grain asSkin(){
  vec3 p=standP.xyz, n=standN; float own=fract(seed.x*61.7);
  vec3 q=vec3(p.x*1.0,p.y-.86,-p.z);
  float a0=tall>.5?.10:1.32; q.xy=rot(a0)*q.xy; n.xy=rot(a0)*n.xy;
  q*=tall>.5?1.02:1.18;
  float at=(p.y+.12*(own-.5)+.05*sin(p.x*20.))/1.72;
  float gone=smoothstep(at-.02,at+.30,numb*1.36-.04);
  // Every pore open, then nothing where the pore was.
  q+=n*vec3(1.,1.,-1.)*(.004+.012*own*(.5+.5*sin(time*2.+p.y*9.+own*6.)));
  q+=gone*vec3(.5*(seed.y-.5),.5*(seed.z-.5),-.5*seed.w);
  q.y-=tall>.5?.18:.10;
  q.z+=tall>.5?2.0:2.0; vec3 s=through(q,1.35);
  float l=pow(max(0.,dot(normalize(vec3(-.55,.55,.62)),n)),1.2)*standP.w, rim=sq(1.-max(0.,n.z));
  vec3 c=mix(vec3(.22,.25,.34),vec3(1.,.90,.80),clamp(l*1.1+.18*rim,0.,1.));
  float edge=exp(-sq((at-numb*1.36+.14)*7.))*step(.001,numb);
  c+=edge*vec3(.7,.55,.35);
  return Grain(s,scaleAt(q.z,1.35)*.0062*density*(.7+.8*own),c,(.035+.34*l*l+.12*rim*rim+.35*edge)*(1.-gone)*arrive,0.);
}
/* 音。 */
Grain asSound(){
  float x=(seed.x*2.-1.)*1.08, lane=floor(seed.y*5.)-2.;
  float env=exp(-x*x*1.7)*(1.-hushed);
  float y=env*(.26*sin(x*9.+time*1.9+lane*.6)*sin(x*3.1-time*.7)+.12*sin(x*31.-time*3.3+lane)+.07*sin(x*67.+time*5.))*(1.-.16*abs(lane));
  y+=(lane*.016+.010*(seed.z-.5))*(1.-hushed)+.002*(seed.w-.5);
  float left=1.-smoothstep(.80,1.,hushed)*step(seed.w,1.);
  return Grain(vec3(x,y*1.1-(tall>.5?.22:.10),.2),(1.+1.5*seed.w)*unit()*1.2,vec3(.78,.86,1.),(.20+.45*env+.35*hushed)*left*(1.-smoothstep(.52,.86,abs(x))),0.);
}
/* 空間。 The room again, but only its edges, and he is dropping out of it. */
Grain asRoom(){
  float d=.42/(.10+room.z), own=fract(seed.x*37.7);
  vec2 n=(room.xy-mid)/halfs*vec2(1.,-1.);
  vec3 q=vec3(n/lens/1.2*d,d);
  float drop=falling*falling;
  q.y+=drop*(3.2+2.*own)*1.1; q.z+=falling*.9; q.x*=1.+.25*drop;
  q+=.004*sin(vec3(own*40.,seed.z*50.,seed.w*60.)+time*vec3(1.1,1.4,.9));
  // Falling draws each point out into a line.
  q.y-=drop*2.4*fract(seed.z*7.)*seed.w;
  vec3 s=through(q,1.2);
  vec3 c=mix(vec3(.40,.50,.74),vec3(1.),room.w);
  float a=(.55+.75*room.w)*arrive*(tall>.5?.55:1.);
  return Grain(s,(1.3+1.7*own*own)*unit()*mix(1.5,1.,clamp(d*.5,0.,1.)),c,a,0.);
}
/* 届いた言葉。 Not heard. The dark has simply arranged itself into it. */
Grain asWord(){
  float i=word.z, own=fract(seed.x*53.3);
  vec2 cell=word.xy; vec2 q;
  if(tall>.5){ if(i>2.5) cell=vec2(cell.y,cell.x)*vec2(1.,1.); q=vec2(cell.x*.36,cell.y*.36+(1.5-i)*.62-.05); }
  else q=vec2(cell.x*.33+(i-1.5)*.62,cell.y*.33-.02);
  vec3 stray=vec3((seed.x-.5)*5.,(seed.y-.5)*4.,(seed.z-.5)*2.);
  float t=clamp(arrive*1.5-own*.5,0.,1.); t=t*t*(3.-2.*t);
  float keep=step(.16,seed.w);
  vec3 at=mix(stray,vec3(q,0.),t*keep);
  // And then it pushes.
  at.xy+=push*push*(normalize(at.xy+.001)*(1.2+3.*own)+.3*(seed.yz-.5)); at.z-=push*1.2*own;
  at+=.004*sin(vec3(own*50.,seed.yz*70.)+time*2.);
  at.z+=2.2; vec3 s=through(at,2.2);
  return Grain(s,(1.+1.5*own)*unit()*1.15*(1.+push*1.5),mix(vec3(.45,.52,.68),vec3(.96,.97,1.),t*keep),(.20+.40*t*keep)*(1.-smoothstep(.55,1.,push)),0.);
}
/* 漂う。 One warm grain, dust, and nothing to measure either by. */
Grain asDrift(){
  if(seed.w>.93){
    float n=fract(seed.x*53.); vec3 e=ball(seed.yz); float r=.006+.034*pow(n,5.);
    vec2 q=selfAt.xy+e.xy*r;
    return Grain(vec3(q*lens,.2),(1.4+2.*n*n)*unit(),vec3(1.,.73,.38),.24,0.);
  }
  vec3 q=vec3((seed.x-.5)*14.,(seed.y-.5)*10.,mod(seed.z*20.-flow*.7,20.)+.3);
  q.xy+=.25*sin(seed.yx*30.+time*.12);
  return Grain(through(q,1.1),clamp(scaleAt(q.z,1.1)*.006*density,1.,4.),vec3(.66,.74,.92),step(.62,seed.w)*.34*exp(-q.z*.12),0.);
}
/* 錨。 A line let down from it, with a heart at the far end. */
Grain asAnchor(){
  if(seed.w>.80||seed.y>.86) return asDrift();
  float k=pow(seed.x,1.1), strand=floor(seed.z*3.), a=k*30.+strand*TAU/3.+time*.4;
  vec2 end=vec2(selfAt.x*.3,-1.55), from=selfAt.xy;
  vec2 q=mix(from,end,k)+(1.-taut)*vec2(.34*sin(k*7.+time*.5)*k,0.)+vec2(.012*cos(a),0.)+.005*(seed.yz-.5);
  // Hunger, wanting, the need to let go: each one is a pull from below.
  float run=fract(beat*.5), wave=exp(-sq((k-1.+run*1.15)*8.));
  q.x+=wave*.022*sin(a*2.);
  float show2=step(k,arrive*1.05);
  vec3 c=mix(vec3(.62,.55,.52),vec3(1.,.52,.28),wave+.65*sq(k));
  if(seed.y<.24){ vec3 e=ball(vec2(fract(seed.y*91.),fract(seed.z*77.))); float r=.30*pow(fract(seed.x*31.),.7)*(1.+.10*breath);
    q=end+vec2(0.,.12)+e.xy*r; c=vec3(1.,.40,.20); wave=.2; }
  return Grain(vec3(q*lens,.2),(1.+1.2*fract(seed.x*71.)+1.6*wave)*unit(),c,(.22+.62*wave)*show2,0.);
}
/* 言葉。 */
Grain asSpeech(){
  float i=speech.z, own=speech.w, h=roll(i,3.1), h2=roll(i,7.7), h3=roll(i,1.3);
  float z=1.7+4.2*fract(h3+i*.31), row=floor(i/7.), col=mod(i,7.);
  vec3 at=vec3((col-3.+.8*(h-.5))*.95*(tall>.5?.55:1.),(row-1.5+.8*(h2-.5))*.98,z-(.55*flow)*.1);
  at.xy*=.42+.30*z*.55;
  at.xy+=.05*sin(time*vec2(.3,.23)+i*3.);
  vec3 q=at+vec3(speech.xy*(.36+.16*h),0.);
  // Strokes come loose, and what is left does not mean anything.
  float loose=clamp(crumble*2.1-.75*h-.55*own,0.,1.);
  q.y-=loose*loose*2.6; q.x+=loose*.5*sin(own*40.+q.y*3.); q.z+=loose*.5*(seed.y-.5);
  float r=length(q.xy)+.001;
  float hit=shout*(1.+.5*sin(r*16.-time*30.))*smoothstep(0.,.3,shout);
  q.xy+=q.xy/r*hit*(.5+3.4*seed.x*shout); q+=shout*.10*sin(vec3(own,seed.xy)*90.+time*50.);
  vec3 s=through(q,1.25);
  float a=(.62-.09*z)*(1.-.75*loose)*smoothstep(.5,1.2,q.z);
  return Grain(s,scaleAt(q.z,1.25)*.0072*density*(.7+.7*seed.x),mix(vec3(.80,.85,.95),vec3(1.,.93,.86),shout),a*arrive+.25*shout*arrive,0.);
}
/* 悲しみ。 A cold rain that has always been falling. Stay, and it turns. */
Grain asRain(){
  float line=float(gl_VertexID/10), tail=float(gl_VertexID%10);
  vec4 k=vec4(roll(line,1.7),roll(line,5.1),roll(line,9.4),roll(line,13.9));
  float z=.6+k.z*k.z*8., sp=.7+.6*k.w;
  float y=mix(1.-fract(k.y+flow*1.1*sp),fract(k.y+flow*.16*sp),smoothstep(.35,.75,warmth));
  vec3 q=vec3((k.x-.5)*2.6*z,(y-.5)*3.*z*.8+tail*.020*z*(1.-warmth)*sp,z);
  q.xy+=warmth*.12*vec2(sin(time*.5+line),cos(time*.4+line*1.3))+warmth*.9*z*(vec2(roll(float(gl_VertexID),23.),roll(float(gl_VertexID),31.))-.5);
  q.xy-=gaze*.10*(1.-z*.1);
  vec3 c=mix(vec3(.42,.56,.80),vec3(1.,.66,.36),smoothstep(.2,.8,warmth+.3*(k.w-.5)));
  return Grain(through(q,1.1),scaleAt(z,1.1)*mix(.0036,.0085,warmth)*density,c,(.46-.034*tail)*exp(-z*.16)*mix(1.,.8,warmth),0.);
}
/* 溶け合う。 Six of them, then five, then one. */
Grain asLights(){
  float i=floor(seed.x*6.), n=fract(seed.x*6.); vec3 e=ball(seed.yz);
  float a=i/6.*TAU+time*.10+join*1.4, R=(.80-.06*sin(time*.4+i*2.))*(1.-smoothstep(0.,1.,join*1.25-.04*i));
  vec3 at=vec3(R*cos(a)*(tall>.5?.62:1.15),R*sin(a)*(tall>.5?1.05:.66),.35*sin(a*2.+time*.3)*R);
  float size=mix(.21+.03*sin(i*2.3),.62,smoothstep(.55,1.,join));
  float r=size*pow(n,.55)*(1.+.06*sin(time*1.2+i));
  vec3 q=at+e*r;
  // They lean toward one another before they touch.
  float reach=step(.80,seed.w)*(1.-smoothstep(.7,1.,join)); float k=fract(seed.y*7.+time*.09+seed.z);
  float b=(mod(i+1.+floor(seed.z*4.),6.))/6.*TAU+time*.10+join*1.4;
  vec3 other=vec3(R*cos(b)*(tall>.5?.62:1.15),R*sin(b)*(tall>.5?1.05:.66),0.);
  q=mix(q,mix(at,other,k)+vec3(0.,.16*sin(PI*k),0.)+e*.04,reach);
  q+=birth*birth*e*(1.+4.*n);
  q.y-=tall>.5?.12:0.;
  q.z+=3.; vec3 s=through(q,2.2);
  vec3 hue[6]=vec3[6](vec3(1.,.72,.42),vec3(.62,.80,1.),vec3(1.,.60,.56),vec3(.74,.95,.74),vec3(.86,.70,1.),vec3(1.,.92,.66));
  vec3 c=mix(hue[int(i)],vec3(1.,.90,.74),smoothstep(.45,1.,join));
  return Grain(s,scaleAt(q.z,2.2)*(.0050+.007*sq(seed.w))*density,c,(.20+.22*(1.-n))*mix(1.,.62,join)*(1.-.6*reach),0.);
}
/* ひとりで背負う。 Everything hangs from one point. Then it does not. */
vec3 node(float i){
  float g=2.39996*i, y=1.-2.*(i+.5)/84., r=sqrt(1.-y*y);
  vec3 p=vec3(r*cos(g),y,r*sin(g))*(1.+.16*sin(i*7.3));
  p*=mix(1.10,1.38,release); p.xz=rot(time*.06+.4)*p.xz; p.yz=rot(.24)*p.yz;
  return p+release*.05*sin(time*vec3(.5,.6,.4)+i*vec3(1.,2.,3.));
}
Grain asWeb(){
  float e=floor(seed.x*84.*3.), i=floor(e/3.), w=mod(e,3.), j=mod(i+(w<.5?5.:w<1.5?8.:13.),84.);
  vec3 A=node(i), N=node(j);
  float mine=fract(seed.y*3.7+roll(i,w)), rel=clamp(release*1.7-roll(i,w+4.)*.7,0.,1.); rel=rel*rel*(3.-2.*rel);
  float heavy=burden*(1.-release);
  vec3 centre=heavy*.028*sin(vec3(37.,43.,31.)*time*.7+vec3(0.,2.,4.));
  float k=mine; vec3 far=mix(centre,N,rel);
  k=mix(k,fract(k+time*.05*(w-.6)),1.);
  vec3 q=mix(A,far,k);
  float sag=sin(PI*k)*(1.-rel)*(.20*(1.-heavy)); q.y-=sag;
  q+=heavy*.012*sin(k*60.+time*40.+i);
  if(w>.5) q+=(1.-rel)*.02*(seed.yzw-.5);
  bool knot=seed.w>.70; float r=0.;
  if(knot){ r=pow(fract(seed.z*17.),2.)*mix(.030,.085,release); q=A+ball(vec2(fract(seed.y*31.),fract(seed.z*71.)))*r; }
  else if(seed.w>.62&&release<1.){ // the one who carries it
    q=centre+ball(seed.yz)*(.05+.13*burden)*pow(fract(seed.x*991.),.5)*(1.-release)+release*release*ball(seed.yz)*3.; r=.02; }
  vec3 hue=.5+.5*cos(TAU*(roll(i,2.)*.9+vec3(.02,.30,.62)));
  vec3 cool=vec3(.56,.64,.80), hot=vec3(1.,.46,.26);
  vec3 c=mix(mix(cool,hot,heavy*smoothstep(1.,.1,length(q))),mix(vec3(.80,.86,.95),mix(hue,vec3(1.,.9,.7),.35),knot?1.:.45),release);
  q.xy-=gaze*.06*q.z; q.y-=tall>.5?.20:0.;
  float s0=tall>.5?.58:.80; q*=s0; q.z+=3.;
  float near=smoothstep(4.3,2.0,q.z);
  return Grain(through(q,2.),scaleAt(q.z,2.)*(knot?.0062:.0040)*density*(.8+.6*seed.z),c,(knot?.44:.30)*(.25+.75*near)*arrive,0.);
}
/* 互いを創る。 Each is made of what the other gives. */
Grain asTwo(){
  float me=step(.5,seed.x), side=me*2.-1., own=fract(seed.x*97.); vec3 p=sitP.xyz, n=sitN;
  float smile=how[int(me)].x;
  // The head inclines, a little.
  float hd=smoothstep(.70,.80,p.y); vec2 h=vec2(p.z-.03,p.y-.72); h=rot(-.24*smile*hd)*h; p.z=mix(p.z,h.x+.03,hd); p.y=mix(p.y,h.y+.72,hd);
  p*=1.+.010*breath*smoothstep(.3,.6,p.y);
  float turn2=side*-1.12; p.xz=rot(turn2)*p.xz; n.xz=rot(turn2)*n.xz;
  float gap=tall>.5?.43:.72, z=tall>.5?2.55:2.75; vec3 root=vec3(side*gap,tall>.5?-.80:-.56,0.);
  vec3 q=root+p; q.z=-q.z*.9;
  vec3 l=normalize(vec3(-side*.85,.35,.40)); float lit=max(0.,dot(n,l))*sitP.w, rim=pow(1.-abs(n.z),2.)*sitP.w;
  float made=clamp(how[int(me)].y*1.5-.5*fract(seed.y*13.),0.,1.);
  float give=step(.84,seed.w), k=fract(seed.y*5.+time*(.07+.05*own));
  vec3 a=vec3(side*(gap-.12),root.y+.66+.22*(seed.z-.5),0.), b=vec3(-side*(gap-.12),root.y+.60+.4*(seed.y-.5),0.);
  vec3 path=mix(a,b,k*k*(3.-2.*k)); path.y+=side*sin(PI*k)*(.12+.16*seed.z); path.z+=.2*sin(PI*k)*side;
  vec3 c=mix(vec3(.30,.15,.09),vec3(1.,.83,.60),clamp(lit*1.25+.30*rim,0.,1.))+smile*hd*vec3(.16,.11,.05);
  float al=(.10+.80*lit+.32*rim+.2*smile*hd)*made; float size=.0060;
  if(give>.5){ q=path; c=mix(vec3(1.,.74,.42),vec3(1.,.93,.80),k); al=.62*sin(PI*k)*how[int(1.-me)].y; size=.0050; }
  else q+=(1.-made)*(ball(seed.yz)*.6);
  q.z+=z; vec3 s=through(q,1.9);
  return Grain(s,scaleAt(q.z,1.9)*size*density*(.75+.7*own),c,al*arrive,0.);
}
/* 仲間。 Set into the photograph, at the size they would have. */
Grain asPeople(){
  int i=int(floor(seed.x*4.)); vec4 w=who[i], h=how[i]; float own=fract(seed.x*97.);
  if(w.w<.001) return none;
  vec4 P=h.x<.5?sitP:h.x<1.5?standP:holdP; vec3 n=h.x<.5?sitN:h.x<1.5?standN:holdN, p=P.xyz;
  // The shade is drawn first and a little inside, then the light over it.
  float light=step(float(most.x+most.y)*.4,float(gl_VertexID)); p-=(1.-light)*.014*n;
  p.x*=1.+.012*breath*smoothstep(.3,.6,p.y);
  p.xz=rot(h.y)*p.xz; n.xz=rot(h.y)*n.xz;
  vec2 uv=w.xy+vec2(p.x,-p.y+p.z*.10)*w.z*vec2(1./.75,1.);
  float near=h.w; uv-=cam*(near-.30); uv=mid+(uv-mid)/(1.-dolly*near);
  vec2 q=(uv-mid)/halfs*vec2(1.,-1.); q+=.0012*sin(seed.yz*60.+time*1.3);
  // Half of the grains keep the room out, thinly; the rest are the light at their edges.
  float rim=pow(1.-abs(n.z),1.7)*P.w, lit=max(0.,dot(n,normalize(vec3(h.z,.45,.30))))*P.w;
  float m=clamp(w.w*1.6-own*.6,0.,1.); q+=(1.-m)*(seed.zw-.5)*.30;
  float px=w.z/halfs.y*frame.y*res.y*.5; // pixels to a metre
  float rise=light*kin*step(.80,fract(seed.y*71.)), up=fract(time*.11+own*7.);
  q+=rise*w.z/halfs.y*vec2(.10*sin(time*.6+own*50.)*up,.42*up);
  vec2 at=q*frame.xy+frame.zw; float deep=.5-.2*near-p.z*.05, on=step(.02,m)*mix(.6,1.,m);
  if(light<.5) return Grain(vec3(at,deep),max(1.2,px*(.025+.007*kin)*density),mix(mix(vec3(.060,.047,.044),vec3(.21,.145,.10),lit)*mix(.5,1.,day),mix(vec3(.70,.56,.40),vec3(1.45,1.27,1.0),clamp(lit*.55+.85*rim+.08*sin(time*.9+p.y*3.),0.,1.)),kin),on,1.);
  vec3 c=mix(vec3(1.,.66,.38),vec3(1.,.93,.80),clamp(lit+rim*.5,0.,1.));
  return Grain(vec3(at,deep-.012),max(1.1,px*.0062*density*(.6+.8*own)),c,on*clamp(.02+.12*lit*lit+.90*rim*rim+.5*rise,0.,1.)*(.35+.65*own)*(1.-rise*up),0.);
}
Grain pick(int f){
  if(f==1) return asSkin(); if(f==2) return asSound(); if(f==3) return asRoom(); if(f==4) return asWord();
  if(f==5) return asDrift(); if(f==6) return asAnchor(); if(f==7) return asSpeech(); if(f==8) return asRain();
  if(f==9) return asLights(); if(f==10) return asWeb(); if(f==11) return asTwo(); if(f==12) return asPeople();
  return none;
}
void main(){
  Grain g=pick(form.x);
  if(gl_VertexID>=most.x) g.a=0.;
  if(turn>0.){
    Grain h=pick(form.y);
    if(gl_VertexID>=most.y) h.a=0.;
    float m=clamp(turn*1.7-seed.z*.7,0.,1.); m=m*m*(3.-2.*m);
    if(form.x==0) g.at=h.at; else if(form.y==0) h.at=g.at;
    if(abs(g.at.x)>4.) g.at=h.at; if(abs(h.at.x)>4.) h.at=g.at;
    g.at=mix(g.at,h.at,m); g.at.xy+=(form.x==0||form.y==0?0.:1.)*sin(PI*m)*.12*vec2(sin(seed.y*TAU+m*3.),cos(seed.x*TAU+m*3.));
    g.size=mix(g.size,h.size,m); g.c=mix(g.c,h.c,m); g.a=mix(g.a,h.a,m); g.cover=mix(g.cover,h.cover,m);
  }
  if(g.a<.004){ gl_Position=vec4(3.,3.,3.,1.); gl_PointSize=1.; return; }
  gl_Position=vec4(g.at,1.); float px=clamp(g.size,1.,14.);
  gl_PointSize=px+.8; soft=px; ink=vec4(g.c,g.a*min(1.,g.size)); solid=g.cover;
}`;
export const grainInk = head + `
in vec4 ink; in float solid; flat in float soft; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5)*(soft+.8), a=1.-smoothstep(max(0.,soft*.5-.55),soft*.5+.35,d);
  if(a<.02) discard;
  a*=ink.a; if(solid>.6&&a<.18) discard;
  o=vec4(ink.rgb*a,a*solid);
}`;

export const soften = head + `
in vec2 v; out vec4 o; uniform sampler2D from; uniform vec2 stepBy;
void main(){
  vec2 uv=v*.5+.5; vec3 c=texture(from,uv).rgb*.227;
  c+=(texture(from,uv+stepBy*1.385).rgb+texture(from,uv-stepBy*1.385).rgb)*.316;
  c+=(texture(from,uv+stepBy*3.23).rgb+texture(from,uv-stepBy*3.23).rgb)*.0703;
  o=vec4(c,1.);
}`;
/* The eye: lids, the mask over them, and the switch behind both. */
export const eye = head + `
in vec2 v; out vec4 o;
uniform sampler2D world, spill; uniform vec2 aspect, res;
uniform float time, lids, mask, off, bloom, veil, split, flash, blackout, shake; uniform vec3 quiet, pale;
void main(){
  vec2 w=v; float glare=0.;
  w+=shake*.012*vec2(sin(time*61.),sin(time*47.+1.));
  if(off>.0){
    // 電源が落ちる。 The picture falls into a line, the line into a point.
    float y=1.-smoothstep(0.,.42,off), x=1.-smoothstep(.40,.78,off);
    y=max(y*y,.0045); x=max(x*x,.0045);
    vec2 q=vec2(w.x/x,(w.y)/y);
    if(abs(q.x)>1.||abs(q.y)>1.){ float d=length(w*aspect/vec2(max(x,.02),max(y,.02))); o=vec4(vec3(.75,.85,1.)*.10*exp(-d*.9)*smoothstep(.1,.4,off)*(1.-smoothstep(.78,1.,off)),1.); return; }
    w=q; glare=smoothstep(.20,.42,off)*1.6;
  }
  vec2 uv=w*.5+.5, d=w*split*.0055*(.3+dot(w,w));
  vec3 c=vec3(texture(world,uv+d).r,texture(world,uv).g,texture(world,uv-d).b);
  vec3 s=texture(spill,uv).rgb;
  c+=bloom*max(vec3(0.),s-.03);
  c=mix(c,s,veil);
  float g=dot(c,vec3(.24,.66,.10));
  c*=1.-.18*(1.-.7*g)*smoothstep(.55,1.75,length(v));
  // Where something is being said, the picture steps back a little.
  c*=1.-quiet.x*smoothstep(-.25,-.80,v.x)-min(quiet.y*smoothstep(.25,.80,v.x),.95)-quiet.z*smoothstep(-.10,.45,v.y);
  c=mix(c,vec3(1.)*(g*.6+.55),clamp(glare,0.,1.))*(1.+glare); if(off>.0) c*=1.-smoothstep(.80,1.,off);
  if(lids>.001){
    float open=(1.-lids)*1.55, gap=open-.34*(1.-lids)*v.x*v.x-abs(v.y+.10*lids), k=.03+.48*lids*(1.-lids);
    float light=smoothstep(-k,k,gap);
    c=c*light+vec3(.20,.045,.02)*g*exp(gap*5.)*lids*(1.-lids)*3.*(1.-light);
    c*=1.-smoothstep(.93,1.,lids);
  }
  if(mask>.001){
    // Cloth, coming down. A little day always gets in beside the nose.
    vec2 p=v*aspect; float edge=1.25-mask*2.6+.10*v.x*v.x;
    float cloth=smoothstep(-.10,.10,p.y/aspect.y-edge);
    float nose=exp(-sq(p.x/(.16+.10*aspect.x))*1.3)*exp(-sq((v.y+1.02)/.13))*smoothstep(.75,.95,mask)*(1.-smoothstep(.97,1.,mask));
    float weave=.5+.5*sin(gl_FragCoord.x*.9)*sin(gl_FragCoord.y*.9);
    vec3 dark=vec3(.010,.010,.013)+.018*weave*exp(-abs(p.y/aspect.y-edge)*7.)*vec3(1.,.95,.9);
    c=mix(c,dark*(1.-smoothstep(.9,1.,mask)),cloth)+nose*vec3(.42,.27,.15)*.8;
  }
  c=mix(c,vec3(.87,.90,.93),max(pale.z*smoothstep(-.10,.45,v.y),max(pale.x*smoothstep(-.30,-.78,v.x),pale.y*smoothstep(.30,.78,v.x))));
  // Too bright for the eye goes to white, and keeps its colour on the way.
  float most=max(c.r,max(c.g,c.b)); if(most>1.) c=mix(c/most,vec3(1.),1.-1./(most*most));
  c=mix(c,vec3(1.),flash);
  c*=1.-blackout;
  c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*(.018*(1.-blackout*.8));
  o=vec4(c,1.);
}`;
