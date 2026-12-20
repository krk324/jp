import * as T from 'three';
import {buildRoom,geometry,memories,dotsRoom} from './art.source.js';
const $=id=>document.getElementById(id),canvas=$('space'),audio=$('ambience'),sound=$('sound'),sub=$('sub'),html=document.documentElement;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const sat=x=>clamp(x,0,1), lin=(a,b,s)=>sat((s-a)/(b-a)),sm=(a,b,s)=>{const t=lin(a,b,s);return t*t*(3-2*t)},bell=(a,b,c,d,s)=>sm(a,b,s)*(1-sm(c,d,s));
const media=matchMedia('(max-width:650px)'),calm=matchMedia('(prefers-reduced-motion:reduce)');
let seed=3875216;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const scalar=value=>({value});
let context,amp,cut;
sound.onclick=async()=>{
 if(!audio.paused){audio.pause();sound.textContent='音を聴く';sound.setAttribute('aria-pressed','false');return}
 try{
   if(!context&&window.AudioContext){context=new window.AudioContext();cut=context.createBiquadFilter();cut.type='lowpass';cut.frequency.value=680;amp=context.createGain();amp.gain.value=.23;context.createMediaElementSource(audio).connect(cut).connect(amp).connect(context.destination)}
   if(context?.state==='suspended')await context.resume();
   audio.volume=context?1:.32;await audio.play();sound.textContent='音を止める';sound.setAttribute('aria-pressed','true');
 }catch{sound.textContent='音を再生できません'}
};
const quad=new T.PlaneGeometry(2,2),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
const flatVert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function run(){
 const mobile=media.matches,r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
 r.setClearColor(0x080910);r.autoClear=false;
 const view=new T.Scene(),sky=new T.Scene(),screen=new T.Scene();
 const cam=new T.PerspectiveCamera(mobile?63:53,1,.12,155);
 const photo=document.getElementById('room-photo'),plate=new T.Texture(photo);
 plate.minFilter=T.LinearMipmapLinearFilter;plate.magFilter=T.LinearFilter;
 const plateReady=scalar(0),plateDim=scalar(new T.Vector2(1600,900));
 function loadPlate(){if(!photo.naturalWidth)return;plateDim.value.set(photo.naturalWidth,photo.naturalHeight);plate.needsUpdate=true;plateReady.value=1;dirty=true;}
 photo.addEventListener('load',loadPlate,{once:true});

 const target=new T.WebGLRenderTarget(1,1);target.samples=mobile?0:2;target.texture.colorSpace=T.SRGBColorSpace;
 const room=buildRoom(view), geo=geometry(view), panes=memories(view,mobile);
 const dir=V(),right=V(),up=V(),focus=V();
 const time=scalar(0),dpr=scalar(1),form=scalar(0),threshold=scalar(0),phase=scalar(0),swirl=scalar(0),aura=scalar(0),grief=scalar(0),pitch=scalar(0),light=scalar(0),tone=scalar(0),memory=scalar(0),touch=scalar(0),vision=scalar(0);
 const roomDay=scalar(0),photoDrift=scalar(new T.Vector2()),photoZoom=scalar(1),fallPhase=scalar(0),senses=scalar(new T.Vector4()),pixel=scalar(new T.Vector2()),lensFocus=scalar(0),saturation=scalar(0),lens=scalar(0),split=scalar(0),shutter=scalar(0),cutBlack=scalar(0),vignette=scalar(0);
 const ratio=scalar(new T.Vector2()),eyes={eye:{value:cam.position},dir:{value:dir},right:{value:right},up:{value:up},ratio};
 const skyMat=new T.ShaderMaterial({vertexShader:flatVert,depthWrite:false,depthTest:false,
  uniforms:{time,form,swirl,aura,grief,pitch,light,tone,memory,touch,threshold,phase,roomDay,photoDrift,photoZoom,plateReady,plateDim,plate:{value:plate},...eyes},defines:{SAMPLES:mobile?9:14},
  fragmentShader:`
   varying vec2 v;uniform vec3 eye,dir,right,up;uniform vec2 ratio,plateDim,photoDrift;
   uniform sampler2D plate;uniform float roomDay,photoZoom,plateReady;
   uniform float time,form,swirl,aura,grief,pitch,light,tone,memory,touch,threshold,phase;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float gaussian(float x,float w){return exp(-x*x*w);}
   vec3 spectrum(float p){return .55+.43*cos(6.28318*(p+vec3(.08,.40,.71)));}
   vec3 kaleido(vec2 q){
     float ang=atan(q.y,q.x), t=phase*2.2+.05*time, rad=length(q);
     float folded=cos(ang*(6.+2.*smoothstep(.12,.88,phase))+1.03*sin(rad*4.2-t)+t*.7);
     float w=rad+.061*folded+(.048+.026*phase)*sin(rad*15.4+3.2*folded-t*1.36);
     float fan=sin(22.5*w-2.6*t +.95*cos(ang*3.0+t));
     float webs=pow(.5+.5*cos(ang*12.+rad*16.0-t),8.)*gaussian(fan*.50,2.0);
     float braid=pow(.5+.5*fan,9.)*(.53+.47*folded);
     float contour=pow(.5+.5*sin(42.*w+t*1.3+2.2*folded),16.);
     float shade=gaussian(rad*.79,1.4)*smoothstep(.01,.26,rad);
     return ((.53*braid+.22*webs)*spectrum(w*.52+folded*.26+t*.119)+.13*contour*spectrum(.35+w*.48-folded*.30))*shade;
   }
   float spectre(vec2 r,float t){
      // Loose hood, shoulder and thinning veils give the passing shape a readable silhouette.
      vec2 p=r; p.x+=.075*sin(p.y*4.6+t)+.04*smoothstep(-.7,.48,p.y);
      float skull=length((p-vec2(-.025,.445))*vec2(4.10,4.53));
      float hood=1.-smoothstep(.70,1.16,skull);
      float face=gaussian(length((p-vec2(-.025,.427))*vec2(7.1,7.3)),1.1)*.22;
      float radius=.14+.228*gaussian(p.y+.09,14.)+.19*smoothstep(.1,.76,-p.y);
      float drop=1.-smoothstep(.73,1.12,abs(p.x+.055*sin(p.y*7.+t))/radius);
      drop*=smoothstep(-.86,-.41,p.y)*(1.-smoothstep(.11,.26,p.y));
      float strands=.59+.41*sin(p.x*36.+p.y*5.+sin(p.y*6.+t)*2.1);
      float tissue=drop*(.53+.47*strands);
      return clamp(tissue*.92+hood*.87-face,0.,1.);
   }
   float torus(vec3 q, float side){
      vec3 p=q-vec3(side*4.2,side*.75,-27.4+side*3.0);
      float t=side*.51;
      vec3 z=vec3(p.x*cos(t)-p.z*sin(t),p.y,p.x*sin(t)+p.z*cos(t));
      z.y+=.66*sin(z.z*.46+side);
      float e=length(vec2(length(z.xz)-6.6,z.y));float a=atan(z.z,z.x);
      float folds=.32+.68*pow(.5+.5*sin(a*8.+e*2.9+time*.35*side),3.);
      return gaussian(e-1.6,.62)*folds + .39*gaussian(e,.095);
   }
   void main(){
      vec2 p=v*2.-1.;vec3 ray=normalize(dir+right*p.x*ratio.x+up*p.y*ratio.y);
      float tex=hash(gl_FragCoord.xy);
      vec3 fog=vec3(0.);float acc=1.;float l=.18+tex*.44;
      if(swirl>.003){
       for(int i=0;i<SAMPLES;i++){
        vec3 q=eye+ray*l;
        float a=torus(q,-1.),b=torus(q,1.);
        float veil=gaussian(q.y+.24*q.x,.033)*gaussian(q.z+28.,.017);
        float fogDensity=(.009+1.29*(a+b)+.40*veil)*swirl;
        float stepWidth=.78+l*.19;
        float ex=1.-exp(-fogDensity*stepWidth*.22);
        vec3 pearl=mix(vec3(.64,.71,1.),vec3(1.,.92,.88),clamp(.36+a-b,0.,1.));
        fog+=acc*ex*pearl*(.29+light*.9+((a+b)*.62));
        acc*=1.-ex;l+=stepWidth;
       }
      }
      vec3 bg=vec3(.019,.018,.033);
      bg+=vec3(.069,.037,.096)*form*gaussian(length(p*vec2(.82,1.1)),1.1);
      bg+=vec3(.031,.035,.085)*swirl;
      vec2 q=p*vec2(1.,1.11);
      vec2 grid=vec2(p.x*clamp(ratio.x/max(.01,ratio.y),.7,1.6),p.y)*1.05;
      float roll=.36*sin(phase*3.1);
      grid=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*grid;
      bg+=form*(kaleido(grid)+.61*kaleido(grid+vec2(.063,-.041)));
      if(threshold>.002){
        vec2 ghost=q-vec2(.49-.65*phase,.08-.12*phase);
        ghost.x*=1.40;ghost.y*=1.09;
        float f=spectre(ghost,phase*4.);
        float wake=spectre(ghost+vec2(.064,-.038),phase*4.1);
        float rim=max(0.,f-spectre(ghost-vec2(.023,.034),phase*4.));
        float veil=max(f*.69+wake*.36-.07,0.);
        bg+=threshold*(vec3(.37,.42,.58)*veil+vec3(.40,.48,.58)*rim*.33+
          vec3(.11,.13,.19)*gaussian(length(ghost),1.56));
      }
      float resonance=gaussian(length((q-vec2(.47-pitch*.25,.22)) * vec2(1.18,1.)),3.5)*aura;
      float inside=gaussian(length(q-vec2(-.18,-.11)),2.6)*grief;
      bg+=vec3(.29,.17,.30)*resonance+vec3(.31,.205,.25)*inside;
      bg+=vec3(.049,.054,.096)*memory*gaussian(length(q+vec2(.06,0.)),1.3);
      bg+=vec3(1.24,1.23,1.31)*touch*(.79+.20*gaussian(length(q*.76),.9));
      bg+=vec3(.13,.070,.035)*tone;
      float shadow=clamp(.98-.34*dot(p,p)*(1.-.71*touch),.57,1.);
      vec3 c=vec3(1.)-exp(-max(vec3(0.),(bg+fog*(.95+light*.52))*shadow));
      c=pow(c,vec3(.88));
      if(plateReady>.5&&roomDay>.001){
        float ia=plateDim.x/plateDim.y, va=ratio.x/max(.01,ratio.y);
        vec2 cover=va>ia?vec2(1.,ia/va):vec2(va/ia,1.);
        vec2 uv=.5+p*.5*cover/photoZoom+photoDrift;
        vec3 daylight=texture2D(plate,clamp(uv,.001,.999)).rgb;
        c=mix(c+vec3((tex-.5)*.009),daylight,roomDay);
      }else c+=vec3((tex-.5)*.009);
      gl_FragColor=vec4(c,1.);
   }`
 });
 sky.add(new T.Mesh(quad,skyMat));
 const postMat=new T.ShaderMaterial({vertexShader:flatVert,depthTest:false,depthWrite:false,uniforms:{scene:{value:target.texture},time,lens,split,saturation,shutter,cutBlack,vignette,tone,vision,form,touch,pixel,lensFocus,senses,fallPhase},
  fragmentShader:`
   varying vec2 v;uniform sampler2D scene;uniform vec2 pixel;uniform vec4 senses;uniform float fallPhase;
   uniform float time,lens,split,saturation,shutter,cutBlack,vignette,tone,vision,form,touch,lensFocus;
   void main(){
    vec2 p=v-.5;float k=length(p);
    vec2 uv=.5+p*(1.+lens*.095*sin(time*1.21+k*7.5)) + lens*.007*vec2(sin(p.y*10.+time*1.4),sin(p.x*11.-time));
    vec2 ab=normalize(p+vec2(.001))*(lens*.0022+split*.0057)*(.36+k);
    vec3 c=vec3(texture2D(scene,clamp(uv+ab,0.,1.)).r,texture2D(scene,clamp(uv,0.,1.)).g,texture2D(scene,clamp(uv-ab,0.,1.)).b);
    float defocus=max(lensFocus*smoothstep(.12,.59,k),senses.x*.68);
    if(form>.001||defocus>.001){
      vec2 d=pixel*(2.0+4.*defocus);
      vec3 blur=(texture2D(scene,clamp(uv+d,0.,1.)).rgb+
        texture2D(scene,clamp(uv-d,0.,1.)).rgb+
        texture2D(scene,clamp(uv+vec2(d.x,-d.y),0.,1.)).rgb+
        texture2D(scene,clamp(uv+vec2(-d.x,d.y),0.,1.)).rgb)*.25;
      c=mix(c,blur,defocus*.85);
      c+=form*.53*max(vec3(0.),blur-vec3(.05))*(1.+vec3(.375,.21,.5));
    }
    c=mix(c, c + (vec3(.075,.074,.09))*(1.-dot(c,vec3(.26,.55,.19))),touch);
    float gray=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(gray),c,1.+saturation*.39);
    c=mix(c,vec3(.56*gray,.63*gray,.76*gray),vision*.32);
    c+=vec3(.13,.06,.013)*tone*gray;
    float closeness=pow(smoothstep(.13,.73,k),1.5)*tone;
    c=mix(c,c*vec3(1.09,.92,.78)+vec3(.09,.031,.015),closeness*.63);
    float aperture=(1.-shutter)*.61+.013;
    float lid=1.-smoothstep(aperture*.72,aperture,abs(p.y)+.27*p.x*p.x);
    c*=mix(1.,lid,smoothstep(.18,.72,shutter));
    c*=1.-vignette*smoothstep(.24,.72,k);
    if(senses.w>.001){
      // Not a literal smell or taste: color and texture disappear, while the trace of touch briefly stays.
      float sensoryGray=dot(c,vec3(.24,.66,.10));
      c=mix(c,vec3(sensoryGray*.85),senses.y*.91);
      float closeIn=.68-.50*senses.x;
      float tunnel=1.-smoothstep(closeIn*.62,closeIn, length(p*vec2(1.0,1.34)));
      c*=mix(1.,tunnel,.90*senses.x);
      float lower=exp(-pow((p.y+.38+1.69*p.x*p.x+fallPhase*.28)*18.,2.))*exp(-8.*p.x*p.x);
      float sideTrace=exp(-pow((abs(p.x)-.38-.084*sin(p.y*6.-fallPhase*3.8))*11.,2.));
      float staining=exp(-9.*dot(p-vec2(-.24,.046),p-vec2(-.24,.046)))+
        .7*exp(-15.*dot(p-vec2(.29,-.18),p-vec2(.29,-.18)));
      float grain=pow(.5+.5*sin(148.*p.x+5.7*sin(p.x*9.)+p.y*4.3),13.);
      float updraft=pow(.5+.5*sin(14.*p.y+26.*p.x-fallPhase*21.),4.)*grain*sideTrace;
      float softHurt=exp(-pow((length(p*vec2(.96,1.2))-.26-senses.w*.21)*15.,2.))*.23*(1.-senses.y);
      vec3 edges=vec3(.23,.20,.32)*updraft*(.36+fallPhase*.47)*exp(-7.*p.y*p.y);
      c+=senses.w*(vec3(.26,.19,.22)*lower*senses.z+vec3(.18,.22,.30)*softHurt+edges+
         vec3(.042,.021,.037)*staining*(1.-senses.y));

    }
    c=mix(c,vec3(.007,.007,.010),cutBlack);
    gl_FragColor=vec4(c,1.);
  }`
 });
 screen.add(new T.Mesh(quad,postMat));
 function sand(N,mode){
   const a=new Float32Array(N*3);for(let i=0;i<a.length;i++)a[i]=rng();const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
   const mat=new T.ShaderMaterial({uniforms:{time,dpr,swirl,light,pitch,grief,role:scalar(mode)},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
     uniform float time,dpr,swirl,light,pitch,grief,role;varying float a,blur;varying vec3 hue;
     const float TAU=6.2831853;
     void main(){
       vec3 s=position;float k=s.x<.50?-1.:1.;float h=fract(s.x*257.36);
       float turn=s.y*TAU+time*.22*k+.79*pitch;
       float tube=s.z*TAU+time*.57+turn*(1.+floor(h*3.))*k;
       float f=pow(fract(s.z*21.37),1.8);
       float localR=(.32+f*1.7)*(1.+.13*sin(turn*4.+tube));
       float rad=6.0+h*1.3+cos(tube)*localR;
       vec3 q=vec3(rad*cos(turn),sin(tube)*localR*1.39,rad*sin(turn));
       float tilt=k*.51 + .13*sin(tube*.75);
       q=vec3(q.x*cos(tilt)+q.z*sin(tilt),q.y+.68*sin(turn*2.+tube),-q.x*sin(tilt)+q.z*cos(tilt));
       q+=vec3(4.2*k, .72*k, -27.4+k*3.0);
       if(role>.5){
         q=vec3((s.x-.5)*33.,(s.y-.5)*19.,-15.-s.z*37.);
         q.xy+=1.24*sin(q.z*.3+vec2(s.y*14.,s.x*15.)+time*.26);
       }
       vec4 vp=modelViewMatrix*vec4(q,1.);float d=-vp.z;
       float weight=smoothstep(.26,1.55,d)*(1.-smoothstep(34.,71.,d));
       float grain=pow(h,2.4);
       float size=(1.23+grain*5.8)*(role<.5?1.:1.98);
       gl_Position=projectionMatrix*vp;gl_PointSize=clamp(dpr*size*4.3/max(.3,d),.85,role<.5?12.:35.);
       blur=role*.58*smoothstep(4.,28.,gl_PointSize);
       float pulse=1.+grief*.17*sin(tube*2.+turn);
       a=swirl*weight*(role<.5?.16+grain*.68:.10+grain*.27)*pulse;
       hue=mix(vec3(.74,.80,1.),vec3(1.,.955,.96),h)*(1.+light*.28);
     }`,
    fragmentShader:`varying float a,blur;varying vec3 hue;void main(){float d=length(gl_PointCoord-.5);float w=(1.-smoothstep(.32,.5,d))*exp(-d*d*mix(72.,12.,blur));gl_FragColor=vec4(hue,a*w);}`
   });
   const o=new T.Points(g,mat);o.frustumCulled=false;view.add(o);return o;
 }
 const sands=[sand(mobile?32800:68600,0),sand(mobile?2500:5400,1)];
 const whiteRoom=dotsRoom(view,room.surfaces,mobile,{time,touch,dpr});
 let width=0,height=0,high=1,points=[],scroll=0,s=0,previous=0,dirty=true,raf=0,initial=true,capIdx=-1;
 const scenes=[...document.querySelectorAll('.chapter')];
 const captions=scenes.map(x=>{
    const p=x.querySelector('.caption');
    return p?{txt:[...p.childNodes].map(n=>n.nodeName==='BR'?'\n':n.textContent).join(''),a:Number(x.dataset.in||.14),b:Number(x.dataset.out||.84),dark:x.dataset.ink==='dark'}:null;
 });
 const gaze=V();
 if(!mobile)window.addEventListener('pointermove',e=>{gaze.x=calm.matches?0:(e.clientX/Math.max(1,width)-.5)*2;},{passive:true});
 function map(y){
   const j=points.findIndex((x,i)=>i>0&&y<x);
   if(j===-1)return scenes.length-1+sat((y-points.at(-1))/Math.max(1,high-points.at(-1)));
   return j-1+sat((y-points[j-1])/Math.max(1,points[j]-points[j-1]));
 }
 function onScroll(){
  if(!points.length)return;scroll=map(scrollY);dirty=true;
  html.style.setProperty('--p',sat(scrollY/high).toFixed(4));
 }
 function resize(){
   width=innerWidth;height=innerHeight;
   dpr.value=Math.min(devicePixelRatio,mobile?1.00:1.22,1600/width,1200/height);
   r.setPixelRatio(dpr.value);r.setSize(width,height,false);target.setSize(Math.round(width*dpr.value),Math.round(height*dpr.value));pixel.value.set(1/target.width,1/target.height);
   cam.aspect=width/height;cam.updateProjectionMatrix();
   const f=Math.tan(T.MathUtils.degToRad(cam.fov)*.5);ratio.value.set(f*cam.aspect,f);
   high=Math.max(1,document.documentElement.scrollHeight-height);
   points=scenes.map(x=>x.getBoundingClientRect().top+scrollY);
   onScroll();
 }
 window.addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){dirty=true;previous=0;if(!raf)raf=requestAnimationFrame(frame)}});
 calm.addEventListener('change',()=>{dirty=true;});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();html.classList.remove('rendered','dead','quiet')});
 canvas.addEventListener('webglcontextrestored',()=>{initial=true;dirty=true});
 function setCaption(val){
  const idx=Math.min(scenes.length-1,Math.floor(val));const frac=val-idx;
  const liminal=idx===1&&frac>.67, dropping=idx===5&&frac>.43;
  const e=liminal?{txt:'白い世界に入る手前で、\nお化けのような何かの気配を感じた。',a:.72,b:.98,dark:false}:dropping?{txt:'背中の支えが消えた。\n自分の身体の輪郭も、わからなくなった。',a:.47,b:.82,dark:false}:captions[idx];
  const mark=liminal?99:dropping?98:idx;
  if(mark!==capIdx){capIdx=mark;sub.textContent=e?.txt??'';sub.classList.toggle('dark',!!e?.dark);}
  const f=e?bell(e.a,e.a+.07,e.b-.08,e.b,frac):0;
  sub.style.setProperty('--sub',f.toFixed(3));sub.style.setProperty('--offset',((1-f)*11).toFixed(2)+'px');
 }
 function frame(t){
  raf=0;if(document.hidden)return;
  raf=requestAnimationFrame(frame);
  if(r.getContext().isContextLost())return;
  const dt=Math.min(.068,(t-(previous||t))/1000);previous=t;
  if(calm.matches&&!dirty)return;dirty=false;
  s=calm.matches?scroll:T.MathUtils.damp(s,scroll,8.5,dt);
  time.value+=calm.matches?0:dt;
  const q=time.value;
  const morph=bell(.93,1.28,1.57,1.91,s), wave=bell(1.99,2.42,3.64,4.28,s);
  const pressure=bell(2.85,3.22,3.66,4.0,s), shared=bell(3.97,4.28,4.75,5.20,s);
  const distance=sm(4.47,5.16,s);
  const fadingSight=bell(4.96,5.40,5.67,5.98,s);
  const fadingTexture=bell(5.05,5.50,5.75,6.0,s);
  const lostSupport=sm(5.53,5.81,s);
  const fall=sm(5.58,5.90,s);
  const lastContact=bell(5.20,5.43,5.57,5.77,s);
  const sensoryMoment=bell(4.97,5.24,5.77,6.04,s);
  senses.value.set(fadingSight,fadingTexture,lastContact,sensoryMoment);fallPhase.value=calm.matches?fall*.46:fall;
  const black=bell(5.57,5.98,6.93,7.21,s), blank=bell(6.31,6.57,6.94,7.18,s);
  const theMemory=bell(6.94,7.31,7.73,8.03,s);
  const crystal=bell(7.98,8.39,8.68,9.02,s), warmth=sm(10.60,11.46,s);
  const breathness=pressure*(calm.matches?.51:.52+.48*Math.sin(q*1.74));
  let x=0,y=.28,z=4,tx=0,ty=.15,tz=-6;
  if(s<1.18){
   const k=sm(0,.98,s);x=-.37+1.13*k;y=.30+.17*k;z=3.77-2.83*k;
   tx=1.05+.58*k;ty=-.05+.30*k;tz=-7.8;
  }else if(s<2.17){
   const k=sm(1.18,2.17,s);x=lerp(.76,0,k);y=lerp(.47,.22,k);z=lerp(.94,-13.9,k);
   tx=lerp(1.63,0,k);ty=lerp(.25,0,k);tz=lerp(-7.8,-31,k);
  }else if(s<4.03){
   const k=lin(2.17,4.03,s);x= Math.sin(k*Math.PI*2.0)*1.82*(1-.38*pressure);
   y=.22+ .56*Math.sin(k*Math.PI)*Math.cos(k*4.9);z=lerp(-13.9,-37.0,k);
   tx=x*.23;ty=.28*Math.sin(k*4.1);tz=z-12.8;
  }else if(s<5.96){
   const k=sm(4.03,5.96,s);x=lerp(-.033,-1.40,k);y=.22-.75*k-fall*(calm.matches?2.:7.0);z=lerp(-37,-52.6,k);
   tx=-.01+.68*distance;ty=.17-fall*4.5-lostSupport*.45;tz=z-12.8;
  }else if(s<8.04){
   const k=sm(6.96,7.90,s);x=lerp(-1.40,1.11,k);y=lerp(calm.matches?-2.53:-7.53,.39,k);z=lerp(-52.6,-61.2,k);
   tx=lerp(.67,-.56,k);ty=lerp(-4.78,.18,k);tz=z-11.2;
  }else{
   const k=sm(8.2,9.20,s), gazeRing=bell(9.87,10.41,10.68,11.33,s), hug=sm(10.96,11.66,s);
   x=lerp(.12,-.15,k)+.43*gazeRing-.12*hug;
   y=lerp(.39,.37,k)-.24*gazeRing+.07*hug;
   z=lerp(3.08,2.77,k)-2.13*gazeRing-.65*hug;
   tx=lerp(.11,.69,k)-.27*gazeRing;
   ty=lerp(.08,.10,k)-.42*gazeRing+.14*hug;
   tz=lerp(-8.80,-9.14,k)+6.35*gazeRing;
  }
  const sensation=warmth*(calm.matches?0:.021*Math.sin(q*.82));
  const startPlate=1-sm(.90,1.13,s), endPlate=sm(8.84,9.09,s);
  roomDay.value=Math.max(startPlate,endPlate)*plateReady.value;
  html.classList.toggle('lightroom',roomDay.value>.80);
  const close=bell(9.92,10.39,10.68,11.14,s);
  photoZoom.value=1.008+.089*close+.038*sm(.13,.92,s)*(1-endPlate);
  photoDrift.value.set((close*.019+.012*sm(.10,.74,s)*(1-endPlate))*(mobile?.56:1),-.028*close);

  lensFocus.value=bell(9.86,10.31,10.68,11.09,s)*.91+warmth*.37;
  cam.position.set(x,y+sensation,z);focus.set(tx,ty+sensation*.3,tz);
  cam.lookAt(focus);cam.getWorldDirection(dir);
  right.set(1,0,0).applyQuaternion(cam.quaternion);up.set(0,1,0).applyQuaternion(cam.quaternion);
  form.value=morph;phase.value=lin(1.11,2.16,s);threshold.value=bell(1.61,1.76,1.93,2.17,s);swirl.value=wave;light.value=wave*lerp(.84,1.45,bell(2.20,2.62,2.92,3.16,s));
  aura.value=shared*(1-.90*distance);
  grief.value=shared*sm(4.21,4.51,s)*(1-sm(4.83,5.14,s));
  pitch.value=burn(s,distance);tone.value=warmth;memory.value=theMemory;touch.value=crystal;
  lens.value=bell(.04,.64,1.08,1.26,s)*.86 +pressure*.29+shared*.11;
  saturation.value=bell(.16,.61,1.06,1.27,s);
  split.value=bell(.21,.79,1.09,1.33,s)*.55+bell(8.83,9.27,9.63,10.01,s)*.75;
  const eyelidA=bell(.87,1.02,1.15,1.33,s)*.97;
  const eyelidB=bell(7.83,7.99,8.10,8.30,s)*.99;
  const eyelidC=bell(8.69,8.83,8.95,9.13,s)*.98;
  shutter.value=Math.max(eyelidA,eyelidB,eyelidC,breathness*.17);
  cutBlack.value=Math.max(black*.998,bell(7.89,8.00,8.12,8.28,s)*.96);
  vignette.value=lerp(.46,.16,wave)*(1-roomDay.value*.87)+pressure*.17+(1-warmth)*bell(8.96,9.3,9.8,10.23,s)*.16;
  vision.value=bell(8.97,9.19,9.73,10.49,s);
  room.update(s,q,warmth,mobile,calm.matches,roomDay.value);whiteRoom.visible=crystal>.004;sands.forEach(x=>x.visible=wave>.004);
  geo(morph,lin(1.06,2.11,s),q);panes(s,theMemory,q,gaze);
  setCaption(s);html.style.setProperty('--end',sm(11.02,11.63,s).toFixed(3));html.classList.toggle('dead',blank>.78);html.classList.toggle('quiet',wave>.7);
  if(!audio.paused){
    const hearing=1-sm(5.05,5.63,s)+sm(6.96,7.45,s);
    const strength=clamp((.28+wave*.22+shared*.12+warmth*.20)*(1-black*.998)*(1-shutter.value*.56)*clamp(hearing,.003,1),.0001,.80);
    if(context&&amp){amp.gain.setTargetAtTime(strength,context.currentTime,.105);cut.frequency.setTargetAtTime(lerp(328,1676,Math.max(warmth,wave))*(1-pressure*.51)*lerp(.20,1,clamp(hearing,0,1)),context.currentTime,.13)}
    else audio.volume=strength;
  }
  r.setRenderTarget(target);r.clear();r.render(sky,flat);r.clearDepth();r.render(view,cam);r.setRenderTarget(null);r.clear();r.render(screen,flat);
  if(initial){initial=false;html.classList.add('rendered')}
 }
 function burn(s,d){return .35*sm(2,3.6,s)+.58*d}
 if(photo.complete)loadPlate();
 resize();s=scroll;raf=requestAnimationFrame(frame);
}
try{run()}catch(e){console.error(e)}
