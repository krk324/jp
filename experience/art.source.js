import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {garden,buildHand} from './daylight.source.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const ease=T.MathUtils.smoothstep;
let seed=13812503;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const box=new T.BoxGeometry(1,1,1);
const std=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function add(g,geo,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o}
const block=(g,m,x,y,z,sx,sy,sz)=>add(g,box,m,x,y,z,sx,sy,sz);
function glowCanvas(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 const grad=x.createRadialGradient(64,64,1,64,64,64);grad.addColorStop(0,'#e7a37be8');grad.addColorStop(.12,'#ecb58e5f');grad.addColorStop(.4,'#e1a8872b');grad.addColorStop(1,'#d89d6f00');x.fillStyle=grad;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
function grain(){
 const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d'), d=x.createImageData(256,96);
 for(let y=0;y<96;y++)for(let xx=0;xx<256;xx++){
  const i=(y*256+xx)*4,k=12*Math.sin(y*.91+.23*Math.cos(xx*.043))+8*rand()+5*Math.cos(xx*.021+y*.18);
  d.data.set([115+k,82+k*.75,67+k*.60,255],i);
 }
 x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
function textile(color,rough=false){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
 const data=ctx.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const off=(y*256+x)*4;const fiber=(rand()-.5)*(rough?39:25)+4*Math.sin(x*1.89+y*.83)+7*Math.sin(y*.41+x*.09)*Math.sin(x*.24);
  data.data[off]=color[0]+fiber;data.data[off+1]=color[1]+fiber;data.data[off+2]=color[2]+fiber;data.data[off+3]=255;}
 ctx.putImageData(data,0,0);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.repeat.set(rough?8:3,rough?8:3);tex.anisotropy=8;return tex;
}
function light(g,hex,i,d,x,y,z){const l=new T.PointLight(hex,i,d);l.position.set(x,y,z);g.add(l);return l}
export function buildRoom(world){
 const g=new T.Group();world.add(g);
 const cream=std(0xf0ebdf), wood=std(0xd6bea6),structure=std(0xc0b3a3), couch=std(0xacadb4,.95),black=std(0x6b5d53), white=std(0xf4eddf);
 const sun=new T.MeshBasicMaterial({map:garden(),color:0xffffff});
 const warm=new T.MeshBasicMaterial({color:0xeee1c4});
 wood.map=grain();wood.map.repeat.set(5,2);
 const fabric=std(0xf5eddf,.93);
 const carpet=std(0xe8e0d8,.99);carpet.map=textile([153,149,147],true);
 const upholstery=std(0xd0d1d6,.95);upholstery.map=textile([125,125,132]);const seam=std(0x92949d,.98);
 const bedding=std(0xf6f0e7,.91);bedding.map=textile([200,193,184]);
 const quilt=std(0xdfded9,.92);quilt.map=textile([181,179,173]);
 const base=std(0xb7b3ae,.90);const timber=std(0xa2968a,.82);

 const surfaces=[];
 function piece(m,x,y,z,a,b,c,surface=false){if(surface)surfaces.push([x,y,z,a,b,c]);return block(g,m,x,y,z,a,b,c)}
 function softPiece(m,x,y,z,a,b,c,r=.10){
  surfaces.push([x,y,z,a,b,c]);return add(g,new RoundedBoxGeometry(a,b,c,4,r),m,x,y,z);
 }
 piece(carpet,0,-2.1,-5.7,20,.20,20,true);
 piece(cream,0,1.5,-12.5,20,7,.19,true);
 piece(cream,-9.8,1.5,-7,.20,7,16,true);piece(cream,9.8,1.5,-7,.20,7,16,true);
 piece(cream,0,4.95,-7,20,.16,16,true);

 piece(structure,1.7,1.61,-12.32,7.7,4.31,.13,true);piece(sun,1.7,1.61,-12.231,7.41,4.05,.031,true);
 for(const x of [-2.09,1.7,5.49])piece(structure,x,1.61,-12.19,.09,4.14,.076,true);
 for(let j=-1;j<=1;j+=2)piece(structure,1.7,1.61+j*2.07,-12.17,7.60,.08,.076,true);
 for(let i=0;i<24;i++){const x=-3.17+i*.066;piece(fabric,x,1.38,-11.92+.115*Math.sin(i*1.12),.108,5.67,.12,i%3===0)}
 // The same furniture is used again in the white particle room.
 softPiece(upholstery,-3.32,-1.69,-5.52,3.52,.49,1.91,.22);
 softPiece(seam,-3.32,-1.89,-5.53,3.16,.27,1.62,.105);
 for(let n=0;n<3;n++){
  const x=-4.37+n*1.049;
  softPiece(upholstery,x,-1.326,-5.17,1.018,.36,1.43,.145);
  softPiece(couch,x,-.842,-6.096,1.038,1.12,.57,.21).rotation.x=-.123;
 }
 softPiece(upholstery,-4.985,-1.244,-5.41,.43,.83,1.77,.165);
 softPiece(upholstery,-1.655,-1.244,-5.41,.43,.83,1.77,.165);
 const pillow=softPiece(seam,-4.18,-.95,-5.66,.67,.62,.28,.13);pillow.rotation.z=-.18;pillow.rotation.x=-.32;
 for(const x of [-4.57,-2.06])for(const z of [-6.12,-4.91])piece(black,x,-1.915,z,.13,.16,.13);

 // Single bed, visibly one pillow, upholstered frame and softly rounded duvet.
 softPiece(base,3.66,-1.75,-7.48,2.12,.36,4.59,.11);softPiece(timber,3.66,-1.03,-9.81,2.28,1.83,.19,.075);
 softPiece(bedding,3.66,-1.355,-7.47,2.14,.416,4.51,.13);
 const sleepingPillow=softPiece(bedding,3.69,-.996,-9.08,1.37,.34,.86,.156);sleepingPillow.rotation.y=.07;
 softPiece(quilt,3.67,-1.104,-7.12,2.19,.24,3.66,.112);
 softPiece(quilt,4.64,-1.298,-7.15,.204,.476,3.57,.092);
 softPiece(quilt,3.69,-.963,-8.56,2.03,.19,.42,.079);
 for(const x of [2.76,4.54])for(const z of [-9.40,-5.62])piece(black,x,-1.96,z,.16,.12,.16);

 const sideTable=softPiece(wood,-.29,-1.36,-6.28,1.45,.13,1.00,.06);
 for(const x of [-.89,.32])for(const z of [-6.66,-5.96])piece(wood,x,-1.70,z,.091,.62,.091,true);
 piece(black,-.32,-1.96,-9.22,.63,.13,.61,true);piece(black,-.32,-.95,-9.22,.048,1.92,.048,true);
 add(g,new T.CylinderGeometry(.31,.53,.47,40),warm,-.32,.11,-9.22);
 piece(white,-.57,-1.257,-6.41,.43,.061,.31,true);
 add(g,new T.CylinderGeometry(.115,.086,.156,30),white,.12,-1.207,-6.37);add(g,new T.CircleGeometry(.096,22),black,.12,-1.126,-6.37).rotation.x=-Math.PI/2;
 g.add(new T.HemisphereLight(0xfffcf6,0xd8d8d5,1.95));const windowLight=light(g,0xfcfff3,61,27,1.6,2.58,-9.61),lamp=light(g,0xffdbaf,14,15,-.32,-.18,-9.22);
 light(g,0xf4f9ff,29,19,-2.7,2.6,-3.2);
 const soft=new T.SpriteMaterial({map:glowCanvas(),transparent:true,depthWrite:false,opacity:.25,blending:T.AdditiveBlending});const glow=new T.Sprite(soft);g.add(glow);glow.position.set(-.32,.04,-9.21);glow.scale.set(4,4,1);
 const {hand,ring,glow:handLight}=buildHand(g);
 const occlude=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.04,.025,.04,.68*(1.-smoothstep(.11,.50,length(v-.5))));}'});
 for(const [x,z,w,h] of [[-.29,-6.28,1.83,1.56],[-3.32,-5.52,4.2,2.21],[3.66,-7.48,2.87,4.75],[-.32,-9.22,1.04,1.03]])add(g,new T.PlaneGeometry(w,h),occlude,x,-1.993,z).rotation.x=-Math.PI/2;
 const setDress=g.children.filter(o=>o!==hand&&(!o.isLight));
 return {g,surfaces,hand,ring,update:(s,t,warmth,mobile,calm,photo)=>{
   g.visible=s<1.1||s>8.81;
   for(const o of setDress)o.visible=photo<.12;
   const lift=ease(s,9.94,10.40)*(1-ease(s,10.68,11.15));
   hand.visible=lift>.006;
   if(hand.visible){
    const breath=calm?0:.011*Math.sin(t*1.63);
    hand.position.set(mobile?.46:.80,-1.53+1.22*lift+breath,-3.12+.43*lift);
    hand.rotation.set(-.48+.19*lift,-.37+.22*lift,.39+.41*lift);
    hand.scale.set(mobile?.88:1.01,mobile?1.07:1.23,mobile?.91:1.01);
    handLight.intensity=.42+.95*ease(s,10.16,10.56);
   }
   windowLight.intensity=s<2?57+12*ease(s,.08,.91):53+19*ease(s,10.62,11.4);
   windowLight.color.setHex(s>10.96?0xffefcc:0xf3faea);
   lamp.intensity=s<2?13:13+14*ease(s,10.6,11.5);
   soft.opacity=s<2?.08:.04+warmth*.17;
 }};

}
export function geometry(world){
 const g=new T.Group();world.add(g);g.position.set(0,0,-14);const threads=[];
 const n=288;
 for(let j=0;j<25;j++){
  const buffer=new Float32Array((n+1)*3);
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(buffer,3));
  const material=new T.LineBasicMaterial({color:new T.Color().setHSL(.80+j*.012% .22,.48,.55+j*.004),transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending});
  const mesh=new T.Line(geom,material);mesh.frustumCulled=false;g.add(mesh);threads.push({mesh,buffer,material,j});
 }
 const hazeMaterial=new T.SpriteMaterial({map:glowCanvas(),color:0xb1a1ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.37});
 const haze=new T.Sprite(hazeMaterial);g.add(haze);haze.scale.set(15,15,1);
 return (strength,mode,t)=>{
  g.visible=strength>.002;if(!g.visible)return;
  g.rotation.set(.13+.13*Math.sin(mode*3.1),-.32+mode*.77,mode*.31);
  hazeMaterial.opacity=strength*.31;
  for(const {j,mesh,buffer,material} of threads){
    const size=.67+j*.202, phi=j*.24, blend=ease(mode,.1,.84);
    for(let i=0;i<=n;i++){
      const a=i/n*Math.PI*2;
      const lobes=(1-blend)*(.23*Math.cos(a*6.+phi)) + blend*(.30*Math.cos(a*4.-phi)+.12*Math.sin(a*9.));
      const th=a+phi+mode*.8+.16*Math.cos(a*2+phi+mode*2.);
      const r=size*(.84+lobes+.11*Math.sin(a*3+phi+mode*4));
      buffer[i*3]=Math.cos(th)*r;
      buffer[i*3+1]=Math.sin(th)*r*(.84+.18*Math.sin(phi+mode));
      buffer[i*3+2]=.18*j-2.+(.21+size*.35)*Math.sin(a*2-phi+mode*2);
    }
    mesh.geometry.attributes.position.needsUpdate=true;
    material.opacity=strength*(.11+.31*Math.pow(Math.sin(j*.47+mode+.08*t),2));
  }
 };
}
function memoryTexture(kind){
 const c=document.createElement('canvas');c.width=512;c.height=288;const x=c.getContext('2d');
 const themes=[['#261b1d','#ae846b','#d9c395'],['#1a2332','#599697','#b2c4c9'],['#201b31','#71567d','#e2b98c'],['#222130','#97737d','#e1b49f'],['#30222f','#bd907d','#dfbeac'],['#2a2438','#778bab','#cfbfca']];
 const [a,b,hi]=themes[kind%themes.length], g=x.createLinearGradient(0,0,480,315);
 g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,512,288);
 x.save();x.translate(kind%2?185:314,122);
 const g2=x.createRadialGradient(0,0,0,0,0,155);g2.addColorStop(0,hi);g2.addColorStop(1,hi+'00');x.fillStyle=g2;x.fillRect(-155,-155,310,310);x.restore();
 x.fillStyle=a;
 if(kind%6===0){for(let j=0;j<10;j++){const h=20+rand()*94;x.fillRect(j*55,288-h,36+rand()*21,h)}x.fillStyle=hi;x.globalAlpha=.45;for(let j=0;j<14;j++){x.fillRect(rand()*510,220+rand()*56,7,2)}}
 else if(kind%6===1){for(let j=0;j<6;j++){x.beginPath();x.moveTo(0,185+j*8);for(let i=0;i<26;i++)x.lineTo(i*21,185+j*8+15*Math.sin(i*.35+j*.65));x.lineTo(512,288);x.lineTo(0,288);x.closePath();x.globalAlpha=.20;x.fill()}}
 else if(kind%6===2 || kind%6===4){x.globalAlpha=.70;x.fillRect(60,10,18,270);x.fillRect(401,10,18,270);x.fillRect(0,179,512,14);x.fillRect(235,69,10,110);x.fillRect(0,246,512,42)}
 else if(kind%6===3){x.globalAlpha=.58;x.beginPath();x.moveTo(0,288);x.lineTo(179,147);x.lineTo(231,166);x.lineTo(342,113);x.lineTo(512,186);x.lineTo(512,288);x.fill()}
 else {for(let i=0;i<18;i++){x.globalAlpha=.065+i*.004;x.fillStyle=i%3===0?hi:a;x.beginPath();x.arc(rand()*512,rand()*288,5+rand()*43,0,Math.PI*2);x.fill()}}
 for(let i=0;i<630;i++){x.globalAlpha=rand()*.12;x.fillStyle=i%2?'white':'black';x.fillRect(rand()*512,rand()*288,3+rand()*4,1)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function memories(world,small){
 const g=new T.Group();world.add(g);const slots=[], tex=Array.from({length:6},(_,i)=>memoryTexture(i));
 let j=0;
 for(let row=0;row<(small?6:9);row++)for(let col=0;col<(small?6:8);col++){
  const x=(col-(small?2.5:3.5))*4.13+(rand()-.5)*1.65,y=(row%3-1)*2.72+(rand()-.5)*1.64,z=-61-row*4.25-rand()*4.22;
  const mat=new T.MeshBasicMaterial({map:tex[j%6],transparent:true,depthWrite:false,side:T.DoubleSide});const w=2.43+rand()*1.8;
  const mesh=add(g,new T.PlaneGeometry(w,w*.575),mat,x,y,z);const edge=new T.LineSegments(new T.EdgesGeometry(mesh.geometry),new T.LineBasicMaterial({color:0xe7cbec,transparent:true,depthWrite:false}));mesh.add(edge);
  slots.push({mesh,edge,mat,x,y,z,j,phase:rand()*10});j++;
 }
 // A nearby panel, separately; its image opens briefly without any visitor input.
 const focus=add(g,new T.PlaneGeometry(5.8,3.26),new T.MeshBasicMaterial({map:tex[0],transparent:true,depthWrite:false}),.6,-.05,-61.8);
 return (s,st,t,look)=>{
    g.visible=st>.004;
    if(!g.visible)return;
    for(const {mesh,edge,mat,x,y,z,j,phase} of slots){
      const appear=ease(s,7.01+(j%9)*.022,7.39+(j%9)*.025);
      const blur=1-ease(s,7.78+(j%3)*.03,8.045);
      const d=look.x*.12;
      mesh.position.set(x+(.30*Math.sin(phase+t*.17))+(x*.18*(1-appear))+d,y+.23*Math.cos(phase+t*.14),z);
      mesh.rotation.set(.045*Math.sin(phase+t*.2),x*.022+.11*Math.sin(phase),.023*Math.sin(phase+t*.3));
      mat.opacity=st*appear*blur*(.36+.37*(.5+.5*Math.cos(phase)));edge.material.opacity=mat.opacity*.28;
    }
    const cue=ease(s,7.22,7.56)*(1-ease(s,7.77,8.01));
    focus.position.set(.78-.62*ease(s,7.33,7.74)+look.x*.06,-.14,-61.0+2.35*cue);
    focus.rotation.y=-.18+.18*cue;focus.material.opacity=st*cue*.84;
 };
}
export function dotsRoom(world,surfaces,small,shared){
 const coords=[],jitter=[];
 for(let k=0;k<surfaces.length;k++){
  const [x,y,z,a,b,c]=surfaces[k];const area=Math.max(a*b,b*c,a*c);const N=Math.min(small?1600:3200,Math.round(Math.max(31,area*(small?32:58))));
  for(let i=0;i<N;i++){
   const face=Math.floor(rand()*6), u=rand()-.5,v=rand()-.5, side=face%2===0?.5:-.5;
   if(face<2)coords.push(x+a*side,y+b*u,z+c*v);
   else if(face<4)coords.push(x+a*u,y+b*side,z+c*v);
   else coords.push(x+a*u,y+b*v,z+c*side);
   jitter.push(rand(),rand(),rand());
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('jitter',new T.Float32BufferAttribute(jitter,3));
 const mat=new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 jitter;uniform float touch,time,dpr;varying float a;
   void main(){
    vec3 pos=position;float z=jitter.x*51.+time*.43;
    vec3 n=sin(vec3(z,z*1.33+pos.y,z*.77+pos.x));
    float migrant=step(.79,jitter.z);
    pos+=n*(.029+1.31*migrant)*(1.-.26*touch);
    pos.y+=migrant*0.46*sin(z*1.36+position.z*.46);
    pos+=(jitter-.5)*3.7*(1.-touch)*(1.-touch);
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    float dist=max(.2,-mv.z);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(dpr*(2.0+4.2*jitter.y)*4.5/dist,1.,18.);
    a=touch*(.41+jitter.z*.59)*(1.-smoothstep(21.,31.,dist));}
  `,
  fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.98,.97,1.,a*exp(-r*r*24.)*(1.-smoothstep(.34,.5,r)));}`
 });
 const mesh=new T.Points(geo,mat);mesh.frustumCulled=false;world.add(mesh);return mesh;
}
