// Everything here is drawn in one of four ways: the space, the grains,
// the views of a life, and the ring. A last pass adds eyelids and light.
const head = `#version 300 es
precision highp float; precision highp int;
const float PI = 3.14159265, TAU = 6.2831853;
float sq(float x){ return x*x; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
export const quad = head + `
out vec2 v;
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p; gl_Position=vec4(p,1.,1.); }`;

/* The space behind the grains. */
export const space = head + `
in vec2 v; out vec4 o;
uniform sampler2D photo; uniform vec4 fit; uniform vec2 aspect;
uniform float drop, time, screen, photoMix, haze, warp, vivid, blur, warm, forms, phase, dim;
uniform vec3 top, low, disc, glow;
// Colours seen with closed eyes: ember, rose, violet, deep water, old gold.
vec3 palette(float t){
  t=fract(t)*5.; float k=smoothstep(0.,1.,fract(t)); int i=int(t);
  vec3 c[6]=vec3[6](vec3(.92,.30,.14),vec3(.80,.20,.46),vec3(.36,.24,.86),vec3(.07,.46,.62),vec3(.94,.66,.28),vec3(.92,.30,.14));
  return mix(c[i],c[i+1],k);
}

// 滲んだ模様。 A pattern with another pattern behind it, without an end.
vec3 pattern(vec2 p){
  vec3 sum=vec3(0.);
  float r0=length(p);
  for(int i=0;i<5;i++){
    float fi=float(i), z=fract(phase*.62+fi/5.);
    float size=exp2(mix(3.6,-1.9,z)), fade=sq(sin(PI*z))*smoothstep(1.,.72,z);
    float n=float(4+(i*2+int(floor(phase*.62+fi/5.)))%5);
    vec2 q=rot(fi*1.7+phase*(mod(fi,2.)<.5?.55:-.42)+.05*time)*p*size;
    float swell=1.+.16*sin(time*.55+fi*2.1+r0*3.);
    q*=swell;
    float a=atan(q.y,q.x), r=length(q), w=TAU/n;
    a=abs(mod(a+.12*sin(r*2.2-time*.4+fi),w)-w*.5);
    q=r*vec2(cos(a),sin(a));
    float m=time*.31+phase*2.+fi*1.9;
    q+=.36*sin(q.yx*1.9+vec2(m,-m*.8));
    q+=.19*sin(q.yx*4.3-vec2(m*1.3,m));
    float f=sin(q.x*2.35)+sin(q.y*3.1+1.4*sin(q.x*1.35+m*.5));
    float g=sin(length(q-vec2(1.25,0.))*5.4-m*1.6);
    // Wet edges: a core, and the colour that has run out of it.
    float line=exp(-sq(f)*15.)*.50+exp(-abs(f)*2.5)*.40;
    float cell=exp(-sq(g)*7.)*.36;
    vec3 c1=palette(.09*fi+r*.13+.05*f+phase*.11), c2=palette(.46+.1*fi-r*.10+.07*g+phase*.07);
    sum+=fade*(line*c1+cell*c2+.16*sq(line)*vec3(1.,.9,.8));
  }
  return sum*smoothstep(.0,.42,r0+.06)*(1.-.80*smoothstep(.62,1.35,r0));
}
void main(){
  vec2 p=(v+vec2(0.,drop))*aspect;
  vec3 c=mix(low,top,smoothstep(-1.,1.,v.y+.12*sin(v.x*1.7)));
  c+=glow*exp(-dot(p,p)*1.5);
  if(disc.z>.001){
    // The white world, seen from below, further and further away.
    float d=length(p), body=1.-smoothstep(disc.x*(1.-disc.y),disc.x*(1.+disc.y),d);
    c=mix(c,vec3(.80,.83,.885),body*disc.z);
    c+=vec3(.50,.56,.68)*disc.z*exp(-max(0.,d-disc.x)*(4.6/(disc.x+.12)))*.52;
  }
  if(forms>.002) c+=forms*pattern(p);
  if(photoMix>.002){
    vec2 n=v/screen;
    // The walls breathe, slowly at first.
    float far=length(n*vec2(1.,.8));
    vec2 b=n+warp*(.040*sin(n.yx*vec2(3.1,2.3)+vec2(time*.62,time*.47))+.022*sin(n.yx*vec2(7.3,6.1)-vec2(time*.8,-time*.66)+3.*n)
      +n*.050*sin(far*5.2-time*.9));
    vec2 uv=((b-fit.zw)/fit.xy)*.5+.5; uv.y=1.-uv.y;
    float over=max(0.,-uv.y);
    uv=clamp(uv,.002,.998);
    float run=warp*.0019;
    vec2 away=normalize(n+.001)*run*(.4+far);
    vec3 q=vec3(textureLod(photo,uv+away,blur).r,textureLod(photo,uv,blur).g,textureLod(photo,uv-away,blur).b);
    // On a tall screen the wall goes on above the photograph.
    q=mix(q,vec3(.905,.885,.852),smoothstep(.0,.16,over));
    float g=dot(q,vec3(.24,.66,.10));
    q=max(vec3(0.),mix(vec3(g),q,1.+vivid*1.15));
    q=mix(q,smoothstep(.04,.96,q),vivid*.55);
    q*=mix(vec3(1.),vec3(1.05,.985,.90),warm);
    q*=dim;
    vec2 edge=abs(n)-1.;
    vec2 pixel=fwidth(n);
    float inside=(1.-smoothstep(-pixel.x,pixel.x,edge.x))*(1.-smoothstep(-pixel.y,pixel.y,edge.y));
    // Morning light on the left, where the title stands.
    float side=aspect.x>aspect.y*1.02?smoothstep(.30,-.62,v.x+.10*sin(v.y*2.+1.)):0.;
    q=mix(q,vec3(.945,.930,.902),haze*side*.93);
    float show=photoMix*(screen<.999?inside:1.);
    if(screen<.999){
      vec2 out2=max(edge,0.)*aspect;
      c+=photoMix*(1.-inside)*vec3(.30,.35,.38)*exp(-length(out2)*6.)*.20*(1.-screen)*3.;
    }
    c=mix(c,q,show);
  }
  o=vec4(max(c,0.),1.);
}`;

/* The grains. One population, all the way through. */
export const grains = head + `
layout(location=0) in vec4 seed;
layout(location=1) in vec4 room;
layout(location=2) in vec4 hue;
layout(location=3) in vec4 hand;
layout(location=4) in vec4 pair;
uniform ivec2 form, most; uniform float turn;
uniform vec4 fit; uniform vec2 lens, res;
uniform float drop, time, screen, density, breath, flow, bend, strain, colour, settle, fall, still, spread, hold, warmth, wander, arrive;
uniform vec3 presence, eye, handAt; uniform vec2 look, handTurn, pairAt; uniform float pairSize, presenceTone, thread, snap;
out vec4 ink; out float solid; flat out float soft;
struct Grain { vec3 at; float size; vec3 c; float a; float cover; };
const Grain none = Grain(vec3(0.,0.,1.),0.,vec3(1.),0.,0.);

vec3 through(vec3 q, float f){
  if(q.z<.04) return vec3(9.,9.,1.);
  return vec3(q.xy*lens*f/q.z, clamp(q.z/70.,0.,1.)*1.98-.99);
}
float scaleAt(float z, float f){ return f*lens.y*res.y*.5/max(z,.04); }

/* 両側で回る輪。 A torus that lives in four dimensions. Turning through the
   fourth, it opens, swallows the eye, and closes again on the other side. */
vec3 torus(float a, float b, float thick, float w, float u){
  float e=.7854+thick;
  vec4 q=vec4(cos(a)*cos(e),sin(a)*cos(e),cos(b)*sin(e),sin(b)*sin(e));
  q.xw=rot(w)*q.xw; q.yz=rot(u)*q.yz;
  return q.xyz/(1.20-q.w);
}
Grain asTorus(){
  float side=seed.x<.5?-1.:1., h=fract(seed.x*91.7);
  // Sand gathers into waves, and the waves run into one another.
  float a=seed.y*TAU+time*(.10+.05*h)*side, b=seed.z*TAU+time*(.34+.10*h)*side;
  // Most of the sand runs in threads, so the turning can be seen.
  float thread=step(.30,fract(seed.w*17.3));
  a=mix(a,(floor(seed.y*84.)+.5+.24*(h-.5))/84.*TAU+time*(.10+.05*step(.5,seed.x))*side+.55*sin(b)*side,thread);
  float wave=sin(a*3.+b*2.-time*.7*side)+.6*sin(a*5.-b*3.+time*.5);
  b+=.17*wave; a+=.07*sin(b*4.+time*.6);
  float thick=.018*wave+.055*(seed.w-.5)*(1.+strain*1.6)+(seed.w>.93?.34*(h-.5):0.);
  float w=bend*side*.92+(side>0.?.5:0.), u=flow*.5*side+.6;
  vec3 q=torus(a,b,thick,w,u);
  vec3 qa=torus(a+.02,b,thick,w,u)-q, qb=torus(a,b+.02,thick,w,u)-q;
  vec3 n=normalize(cross(qa,qb)+1e-6);
  q=q*1.72+vec3(side*(2.75-1.2*strain),.16*side,0.);
  q+=strain*.045*sin(vec3(17.,23.,19.)*seed.wzy*TAU+time*vec3(9.,7.,8.))*(.4+h);
  q-=eye; q.xz=rot(look.x)*q.xz; q.yz=rot(look.y)*q.yz;
  float d=q.z;
  vec3 s=through(q,1.05);
  n*=sign(-dot(n,q)+1e-5);
  float light=.5+.5*dot(n,normalize(vec3(-.35,.80,-.48)));
  float haze=smoothstep(3.,14.,length(q));
  vec3 c=mix(vec3(.25,.29,.40),vec3(1.),smoothstep(.16,.84,light+.13*wave+.14*(h-.5)));
  c=mix(c,vec3(.915,.93,.955),haze*.85);
  c=mix(c,c*vec3(.86,.80,.80),strain*.55);
  float size=scaleAt(d,1.05)*(.0074+.0080*seed.w*seed.w)*density;
  return Grain(s,clamp(size,1.05,7.*density),c,smoothstep(.04,.5,d)*(1.-.35*haze),1.);
}

/* 姿のないだれか。 Nothing is drawn where the other is. Only the dust knows. */
vec3 ball(vec2 u){ float z=u.x*2.-1., a=u.y*TAU; return vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z); }
Grain asNear(){
  vec3 q=vec3((seed.x-.5)*11.,(seed.y-.5)*8.,.7+seed.z*9.);
  // Dust drifts toward whoever it is, and gathers there.
  if(seed.w<.5){ vec3 e=ball(seed.xy); q=presence+e*(.5+2.6*pow(fract(seed.w*31.7),1.6)); }
  q+=.22*sin(vec3(seed.w,seed.x,seed.y)*TAU*2.+time*vec3(.21,.17,.13));
  vec3 d=q-presence;
  float l=length(d), pulse=.5+.5*sin(time*2.1), R=.92+.05*pulse;
  float felt=exp(-sq(max(0.,l-R)*1.05));
  float shell=0.;
  if(l<R*1.75){
    // Grains that would be inside are held at the surface, trembling.
    vec3 e=d/l;
    // No outline to it. It swells and thins, and never settles into a figure.
    float lump=sin(dot(e,vec3(2.1,3.3,1.7))+time*.7)+sin(dot(e,vec3(-3.1,1.9,2.6))-time*.53)+.6*sin(dot(e,vec3(5.2,-4.1,3.4))+time*.9);
    float to=R*(.92+.20*lump+.75*sq(fract(seed.w*57.1))*fract(seed.x*13.7)+.05*presenceTone*sin(time*11.+seed.x*60.));
    q=presence+d/l*mix(l,to,smoothstep(R*1.75,R*1.05,l));
    shell=smoothstep(R*1.75,R*1.05,l);
  }
  float run=0.;
  if(seed.w>.86&&presenceTone>.01){
    // What the other feels, arriving here.
    float k=fract(seed.x*7.3+time*(.10+.07*seed.y));
    vec3 to=vec3(.10*(seed.y-.5),-.62+.12*(seed.z-.5),.55);
    vec3 from=presence+R*ball(seed.xy);
    vec3 path=mix(from,to,k*k*(3.-2.*k));
    path+=sin(PI*k)*.95*vec3(sin(seed.y*TAU+k*5.+time*.4),cos(seed.z*TAU+k*4.),.2);
    run=presenceTone*step(.001,presenceTone);
    q=mix(q,path,run);
    shell=max(shell*(1.-run),run*.85*sin(PI*k));
  }
  // The last thing that joined them, drawn thinner and thinner, by the fingertips.
  float line=step(.50,seed.w)*step(seed.w,.86)*thread;
  if(line>.001){
    float k=seed.y*2.-1., e=abs(k), way=k<0.?-1.:1., a=seed.x*TAU;
    float waist=(.010+.035*(1.-snap))*step(e,2.)+.92*pow(e,2.6);
    float rr=waist*sqrt(fract(seed.w*77.7));
    vec3 at=vec3(k*2.5+way*snap*(1.7*(1.-.5*e)+.4),.10*sin(k*2.6+time*.4)-.22*k+rr*sin(a+k*3.+time*.25),2.9+rr*cos(a+k*3.+time*.25));
    q=mix(q,at,line);
    shell=mix(shell,(1.-sq(e))*(.42+.75*exp(-e*7.))*(1.-.75*snap),line);
  }
  vec3 s=through(q,1.15);
  vec3 cold=vec3(.50,.55,.66), hurt=vec3(.90,.47,.38);
  vec3 c=mix(cold,mix(vec3(.80,.86,1.),hurt,presenceTone),shell);
  float a=(.10+.30*seed.w*seed.w)*(1.-smoothstep(5.,9.5,q.z))*smoothstep(.12,.7,q.z)+shell*(.34+.32*pulse*presenceTone);
  return Grain(s,clamp(scaleAt(q.z,1.15)*(.0055+.010*sq(seed.w))*density,1.,7.*density),c,a,0.);
}

/* 落ちる。 On his back, so the light he falls away from stays in front. */
Grain asFall(){
  float line=float(gl_VertexID/14), tail=float(gl_VertexID%14);
  vec4 k=vec4(hash(vec2(line,1.7)),hash(vec2(line,5.1)),hash(vec2(line,9.4)),hash(vec2(line,13.9)));
  float speed=.35+.65*k.w;
  float z=.25+fract(k.x+fall*speed)*19.;
  z-=tail*.034*(.3+min(3.,arrive))*speed*min(1.6,z*z*.11);
  float a=k.y*TAU+.10*sin(z*.4+time*.3), r=.55+4.2*k.z*k.z+.2*sin(z*.9+a*3.);
  vec3 q=vec3(r*cos(a),r*sin(a),max(.1,z));
  q.xy*=1.+.05*sin(time*.8);
  vec3 s=through(q,1.05);
  float lit=exp(-z*.10);
  return Grain(s,clamp(scaleAt(q.z,1.05)*.0078*density,1.,6.*density),mix(vec3(.58,.66,.84),vec3(.93,.95,1.),lit),
    (.80-tail*.055)*lit*smoothstep(.15,1.2,z),0.);
}

/* 息。 A ring that opens and closes with the breath, until it is forgotten. */
Grain asBreath(){
  float a=seed.x*TAU, own=seed.y+seed.z+seed.w-1.5;
  float R=.60+.17*breath;
  float brush=.55+.45*sin(a+.9);
  float r=R+own*(.030+.055*brush*brush)+.012*sin(a*5.+time*.6);
  vec2 q=r*vec2(cos(a),sin(a));
  // Let go, and every grain leaves by its own way.
  float leave=max(0.,still*1.5-seed.w*.5);
  q+=leave*(normalize(q)*(.25+1.6*seed.z)+vec2(-q.y,q.x)*1.2)+leave*.1*sin(seed.zx*40.+time);
  vec3 s=vec3(q*lens*vec2(1.),.2);
  return Grain(s,(1.1+2.1*seed.w*seed.w)*density*res.y/900.*1.2,mix(vec3(.72,.77,.88),vec3(1.,.93,.84),still*.8+.2*seed.y),
    (.20+.44*brush)*(.62+.38*breath)*sq(1.-clamp(leave,0.,1.)),0.);
}

/* 「私」。 One warm grain, then nothing that could be called one. */
Grain asSelf(){
  float n=fract(seed.x*53.);
  vec3 dir=normalize(vec3(seed.yzw-.5)+.001);
  float r=(.010+.030*pow(n,5.))+spread*(.15+1.9*pow(seed.w,.7));
  vec2 q=dir.xy*r+vec2(.10*sin(time*.23),.07*sin(time*.31+1.))*(1.-min(1.,spread));
  q+=spread*.12*sin(q.yx*3.+time*.2+seed.xy*6.);
  float a=(seed.x<.30?1.:0.)*(.30/(1.+spread*9.))*smoothstep(1.,.45,spread);
  return Grain(vec3(q*lens,.2),(1.5+2.2*n*n)*density*res.y/900.,vec3(1.,.73,.38),a,0.);
}
Grain asDust(){
  vec3 q=vec3((seed.x-.5)*16.,(seed.y-.5)*10.,mod(seed.z*22.-flow*4.,22.)+.3);
  vec3 s=through(q,1.1);
  float k=step(.8,seed.w);
  return Grain(s,clamp(scaleAt(q.z,1.1)*.006*density,1.,4.),vec3(.70,.78,.95),k*.34*exp(-q.z*.11),0.);
}

/* 白い部屋。 The photograph, taken apart into light and walked around in. */
Grain asRoom(){
  float loose=settle, own=fract(seed.x*37.7);
  vec2 px=room.xy; float d=room.z;
  // One grain in five belongs to nothing yet, and crosses from thing to thing.
  float cross2=step(.78,seed.w)*loose, k=fract(seed.y*3.1+time*(.028+.03*own));
  vec3 q=vec3((px.x-880.)/900.,(440.-px.y)/900.,1.)*d*4.6;
  if(cross2>0.){
    vec2 px2=vec2(fract(px.x/1600.+.17+.5*seed.z)*1600.,mix(px.y,430.,.55)+260.*(seed.x-.5));
    vec3 to=vec3((px2.x-880.)/900.,(440.-px2.y)/900.,1.)*mix(d,.86,.6)*4.6;
    float e=k*k*(3.-2.*k);
    q=mix(q,to,e*cross2);
    q+=cross2*sin(PI*k)*vec3(.16*sin(seed.z*30.+k*7.),.42*(.4+own),-.36*own);
  }
  q+=loose*(.013+.040*sq(seed.z))*sin(vec3(own*40.,seed.z*50.,seed.w*60.)+time*vec3(1.1,1.4,.9));
  // Gathered out of the dark when the eyes open.
  float come=max(0.,arrive*1.6-seed.z*.6);
  q+=(1.-smoothstep(0.,1.,come))*vec3(seed.x-.5,seed.y-.5,seed.w-.5)*vec3(5.,3.4,2.);
  vec3 v=q-eye; v.xz=rot(look.x)*v.xz; v.yz=rot(look.y)*v.yz;
  vec2 back=vec2(880.+900.*v.x/max(.05,v.z),440.-900.*v.y/max(.05,v.z));
  vec2 ndc=(vec2(back.x/800.-1.,1.-back.y/450.)*fit.xy+fit.zw)*screen;
  float lum=room.w;
  // White on white: light gives them their edges.
  float shade=smoothstep(.12,.90,lum);
  vec3 white=mix(vec3(.26,.32,.47),vec3(1.),shade)+.10*(own-.5);
  white=mix(white,vec3(1.),cross2*.9);
  float haze=smoothstep(2.2,4.8,v.z);
  white=mix(white,vec3(.90,.92,.95),haze*.16);
  vec3 c=mix(white,hue.rgb,colour);
  float size=(1.15+2.0*own*own+cross2*.7)*density*fit.y*screen*res.y/800.*mix(1.75,1.15,smoothstep(.5,1.,d));
  size*=mix(1.,1.5,colour);
  float a=v.z>.06?1.:0.;
  return Grain(vec3(ndc,clamp(v.z/9.,0.,1.)*1.98-.99),max(1.05,size),c,a*(.72+.28*cross2),1.);
}

vec3 handSpace(vec3 q){
  q.xz=rot(handTurn.x)*q.xz; q.yz=rot(handTurn.y)*q.yz; q.xy=rot(-.10)*q.xy;
  return vec3(q.xy,-q.z)*vec3(1.)+handAt;
}
Grain asHand(){
  vec3 q=hand.xyz;
  float own=fract(seed.x*71.3);
  // The wrist has not quite come back yet.
  float gone=smoothstep(-1.02,-2.1,q.y+.30*(own-.5))*(1.-.35*hold);
  q+=(1.-hold)*.06*(seed.yzw-.5)*(1.+3.*step(.9,own));
  q+=gone*vec3(.5,-.3,.3)*(seed.yzw-.5);
  vec3 v=handSpace(q);
  vec3 s=through(v,1.9);
  float l=hand.w;
  vec3 skinC=mix(vec3(.17,.095,.080),vec3(.66,.455,.37),smoothstep(.05,.62,l));
  skinC=mix(skinC,vec3(.985,.86,.775),smoothstep(.55,1.12,l));
  vec3 grey=mix(vec3(.23,.26,.32),vec3(.96,.97,1.),smoothstep(.05,1.,l));
  vec3 c=mix(grey,skinC,warmth)*(.93+.14*own);
  return Grain(s,scaleAt(v.z,1.9)*.0140*density*(.8+.45*own),c,1.-gone,1.);
}

/* 抱き合う二人。 Ink on the paper of the everyday. */
Grain asPair(){
  vec2 q=pair.xy; float id=pair.w, own=fract(seed.x*61.9);
  float body=id<1.5?1.:0.;
  float air=.5+.5*sin(time*.95);
  // Two breaths that have found the same time.
  q.x+=body*(q.y>.4?1.:0.)*(.0045*air)*(q.x+(id<.5?.09:-.09))*9.*smoothstep(.38,.7,q.y);
  q.y+=body*.0035*air*q.y;
  vec2 p=(q*pairSize+pairAt);
  float w=.5+.5*own;
  vec3 c=vec3(.085,.08,.085); float a=.90, size=1.05+.75*own;
  if(id>.5&&id<1.5){ c=vec3(.33,.315,.31); a=.78; }
  if(id>1.5&&id<2.3){ c=vec3(.42,.38,.34); a=.42*w; size=1.2; }
  if(id>2.3&&id<2.9){ c=vec3(.45,.38,.32); a=.34*w; size=1.3; }
  if(id>2.9){ c=vec3(.93,.66,.23); a=(.50+.25*air); size=1.3; p+=.012*pairSize*sin(time*.7+seed.zw*20.); }
  size*=density*pairSize*lens.y*res.y/760.;
  return Grain(vec3(p*lens,-.2-pair.z),max(1.05,size),c,a,1.);
}
Grain pick2(int f){
  if(f==1) return asNear();
  if(f==2) return asTorus();
  if(f==3) return asFall();
  if(f==4) return asBreath();
  if(f==5) return asSelf();
  if(f==6) return asDust();
  if(f==7) return asRoom();
  if(f==8) return asHand();
  if(f==9) return asPair();
  return none;
}
// On a tall screen the words stand above, so everything else sits lower.
Grain pick(int f){ Grain g=pick2(f); if(f>0&&f<7) g.at.y-=drop; return g; }
void main(){
  Grain g=pick(form.x);
  if(gl_VertexID>=most.x) g.a=0.;
  if(turn>0.){
    Grain h=pick(form.y);
    if(gl_VertexID>=most.y) h.a=0.;
    float m=clamp(turn*1.7-seed.z*.7,0.,1.); m=m*m*(3.-2.*m);
    if(form.x==0) g.at=h.at; else if(form.y==0) h.at=g.at;
    if(abs(g.at.x)>4.) g.at=h.at+vec3(.4*(seed.xy-.5),0.);
    if(abs(h.at.x)>4.) h.at=g.at+vec3(.4*(seed.xy-.5),0.);
    vec2 arc=sin(PI*m)*.13*vec2(sin(seed.y*TAU+m*3.),cos(seed.x*TAU+m*3.));
    g.at=mix(g.at,h.at,m); g.at.xy+=arc*(form.x==0||form.y==0?0.:1.);
    g.size=mix(g.size,h.size,m); g.c=mix(g.c,h.c,m); g.a=mix(g.a,h.a,m); g.cover=mix(g.cover,h.cover,m);
  }
  if(g.a<.004){ gl_Position=vec4(3.,3.,3.,1.); gl_PointSize=1.; return; }
  gl_Position=vec4(g.at,1.);
  float px=max(1.,g.size);
  gl_PointSize=px+.8;
  soft=px;
  ink=vec4(g.c,g.a*min(1.,g.size)); solid=g.cover;
}`;
export const grainInk = head + `
in vec4 ink; in float solid; flat in float soft; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5)*(soft+.8);
  float a=1.-smoothstep(max(0.,soft*.5-.55),soft*.5+.35,d);
  if(a<.02) discard;
  a*=ink.a;
  if(solid>.6&&a<.18) discard;
  o=vec4(ink.rgb*a,a*solid);
}`;

/* 並んだ映像。 The past and the future, side by side and all at once. */
export const panes = head + `
layout(location=0) in vec4 seat; // column, row, depth, own
uniform vec2 lens; uniform float drop, zoom, time, travel, show, mode; uniform vec2 gaze; uniform vec4 memory;
out vec2 v; out vec3 tone; flat out vec2 spot; out float flip;
vec2 corner(){ int i=gl_VertexID%6; return vec2(i==1||i==2||i==4?1.:0.,i==2||i==4||i==5?1.:0.); }
void main(){
  vec2 c=corner(); v=c;
  float own=seat.w;
  vec3 at; float w=1.30, k;
  float id=mod(seat.x*5.+seat.y*3.+seat.z*7.,16.);
  if(mode<.5){
    float depth=11.*3.1;
    float z=mod(seat.z*3.1-travel,depth)+.9;
    at=vec3((seat.x+.5*mod(seat.z,2.))*1.92,seat.y*1.24+.10*sin(own*TAU+time*.3),z);
    at.xy-=vec2(.35,.1)+gaze*vec2(.5,.28);
    vec2 s=at.xy*lens*zoom/z;
    // Attention is enough to bring one closer.
    float look=exp(-dot((s-gaze*vec2(.9,.9))/lens,(s-gaze*vec2(.9,.9))/lens)*1.5)*smoothstep(14.,4.,z);
    k=smoothstep(depth,depth*.3,z)*smoothstep(.9,2.4,z)*(.45+1.25*exp(-z*.11));
    k*=.42+.95*look+.22*sin(time*.5+own*TAU)*.5;
    k*=smoothstep(own*.62,own*.62+.3,show);
    w*=1.+.10*look;
    tone=vec3(k,look,1.);
  }else{
    // Behind the ring: older ones first, one after another.
    float step2=memory.x-seat.x*1.;
    at=vec3(memory.y+(.5-step2)*1.9,memory.z+.10*sin(seat.x*2.),4.6);
    k=smoothstep(0.,.32,step2)*(1.-smoothstep(.8,1.25,step2));
    if(seat.x>5.5) k=smoothstep(0.,.4,step2);
    if(seat.x>5.5) at.x=memory.y+(.5-min(step2,.62))*1.9;
    id=seat.y; w=2.3; k*=show; tone=vec3(k,.8,1.);
  }
  vec2 p=(c-.5)*vec2(w,w*.625);
  float yaw=.16*sin(own*9.+time*.12);
  vec3 q=at+vec3(p.x*cos(yaw),p.y,p.x*sin(yaw));
  spot=vec2(mod(id,4.),floor(id/4.)); flip=step(.5,fract(own*7.));
  if(k<.004||q.z<.08){ gl_Position=vec4(3.,3.,3.,1.); return; }
  gl_Position=vec4(q.xy*lens*(mode<.5?zoom:1.02)/q.z-vec2(0.,mode<.5?drop:0.),.92,1.);
}`;
export const paneInk = head + `
in vec2 v; in vec3 tone; flat in vec2 spot; in float flip; out vec4 o;
uniform sampler2D atlas;
void main(){
  vec2 u=v; if(flip>.5) u.x=1.-u.x;
  vec2 uv=(spot+vec2(clamp(u.x,.008,.992),1.-clamp(u.y,.012,.988)))/4.;
  vec3 c=texture(atlas,uv).rgb;
  vec2 e=min(v,1.-v)/fwidth(v);
  float rim=1.-smoothstep(.6,1.8,min(e.x,e.y));
  c=c*(1.05+.7*tone.y)+rim*vec3(.40,.44,.52)*(.35+.65*tone.y);
  c+=.05*vec3(.6,.7,1.);
  o=vec4(c*tone.x,tone.x*.55);
}`;

/* 指輪。 */
export const ring = head + `
layout(location=0) in vec2 at;
uniform vec2 lens; uniform vec3 handAt, spotAt, axis; uniform vec2 handTurn; uniform float radius;
out vec3 n, q;
void main(){
  float a=at.x*TAU, b=at.y*TAU;
  vec3 y=normalize(axis), x=normalize(cross(y,vec3(0.,0.,1.))), z=cross(x,y);
  // A plain band: flat inside, softly rounded outside.
  vec2 s=vec2(sign(cos(b))*pow(abs(cos(b)),.62)*.0125,sign(sin(b))*pow(abs(sin(b)),.55)*.034);
  vec3 r=cos(a)*x+sin(a)*z*.93;
  vec3 p=spotAt+r*(radius+s.x)+y*s.y;
  vec3 m=normalize(r*cos(b)/.0125*.013+y*sin(b)*.55);
  p.xz=rot(handTurn.x)*p.xz; p.yz=rot(handTurn.y)*p.yz; p.xy=rot(-.10)*p.xy;
  m.xz=rot(handTurn.x)*m.xz; m.yz=rot(handTurn.y)*m.yz; m.xy=rot(-.10)*m.xy;
  vec3 v=vec3(p.xy,-p.z)+handAt;
  n=vec3(m.xy,-m.z); q=v;
  gl_Position=vec4(v.xy*lens*1.9/v.z,clamp(v.z/70.,0.,1.)*1.98-.99,1.);
}`;
export const ringInk = head + `
in vec3 n, q; out vec4 o;
uniform sampler2D photo; uniform float time, show, gleam;
void main(){
  vec3 m=normalize(n), e=normalize(q), r=reflect(e,m);
  // It holds the whole room, very small.
  vec2 uv=vec2(.5+.42*r.x,.46-.42*r.y);
  vec3 c=textureLod(photo,clamp(uv,.01,.99),5.0).rgb;
  float g=dot(c,vec3(.3,.6,.1));
  c=mix(vec3(g),c,.35)*vec3(.98,.99,1.03);
  c=pow(c,vec3(1.7))*1.5;
  float rim=pow(1.-max(0.,-dot(e,m)),3.);
  c+=rim*.35;
  float sun=pow(max(0.,dot(r,normalize(vec3(-.42+.25*sin(time*.4),.66,-.60)))),46.);
  c+=vec3(1.,.80,.45)*sun*(1.2+1.6*gleam);
  c=mix(c,c*vec3(1.05,.98,.88),gleam);
  c*=.35+.65*smoothstep(-.9,.35,-m.z+.4*m.y);
  o=vec4(c*show,show);
}`;

export const soften = head + `
in vec2 v; out vec4 o; uniform sampler2D from; uniform vec2 stepBy;
void main(){
  vec2 uv=v*.5+.5; vec3 c=texture(from,uv).rgb*.227;
  c+=(texture(from,uv+stepBy*1.385).rgb+texture(from,uv-stepBy*1.385).rgb)*.316;
  c+=(texture(from,uv+stepBy*3.23).rgb+texture(from,uv-stepBy*3.23).rgb)*.0703;
  o=vec4(c,1.);
}`;
/* The eye itself: lids, light that spills, and the end of light. */
export const eye = head + `
in vec2 v; out vec4 o;
uniform sampler2D world, spill; uniform vec2 aspect, res;
uniform float time, lids, bloom, veil, tunnel, drain, blackout, split;
void main(){
  vec2 uv=v*.5+.5; vec2 p=v*aspect;
  vec2 d=v*split*.0045*(.3+dot(v,v));
  vec3 c=vec3(texture(world,uv+d).r,texture(world,uv).g,texture(world,uv-d).b);
  vec3 s=texture(spill,uv).rgb;
  c+=bloom*max(vec3(0.),s-.03);
  c=mix(c,s,veil);
  float g=dot(c,vec3(.24,.66,.10));
  c=mix(c,vec3(g)*vec3(.93,.97,1.05),drain);
  c*=1.-tunnel*smoothstep(1.15-tunnel*1.05,1.35-tunnel*.55,length(p*vec2(.86,1.1)));
  c*=1.-.20*(1.-.7*g)*smoothstep(.55,1.75,length(v));
  if(lids>.001){
    float open=(1.-lids)*1.55, curve=.34*(1.-lids)*v.x*v.x;
    float gap=open-curve-abs(v.y+.10*lids);
    float w=.03+.24*lids*(1.-lids)*2.;
    float light=smoothstep(-w,w,gap);
    // Daylight glows red through closed skin.
    vec3 skin=vec3(.20,.045,.02)*g*exp(gap*5.)*lids*(1.-lids)*3.;
    c=c*light+skin*(1.-light);
    c*=1.-smoothstep(.93,1.,lids);
  }
  c*=1.-blackout;
  c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*(.016*(1.-blackout*.8));
  o=vec4(c,1.);
}`;
