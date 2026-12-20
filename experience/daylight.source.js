import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
let seed=4114;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export function garden(){
 const c=document.createElement('canvas');c.width=960;c.height=580;
 const x=c.getContext('2d');
 const sky=x.createLinearGradient(0,0,80,580);sky.addColorStop(0,'#ebf4e5');sky.addColorStop(.54,'#d7e6bf');sky.addColorStop(1,'#78955d');x.fillStyle=sky;x.fillRect(0,0,960,580);
 const greens=['#496e46','#5c8053','#729754','#93ab63','#a4bb78','#c5d398','#386248','#517656','#dde6b0'];
 for(let layer=0;layer<3;layer++){
   x.filter=layer===0?'blur(12px)':layer===1?'blur(4px)':'blur(1.55px)';x.globalAlpha=layer===0?.82:layer===1?.48:.72;
   for(let i=0;i<(layer===2?880:460);i++){
      const u=rand(),v=rand(),X=u*1000-20,Y=v*630-30;
      const wall=(u<.3||u>.84)?1.0:.65;const canopy=.61+.28*Math.sin(u*5.5+.75);
      if(Y<61&&u>.22&&u<.75&&rand()>.24)continue;
      if(Y<(1-canopy)*280&&rand()>.3)continue;
      if(rand()>wall&&Y<250)continue;
      const link=rand(),a=(layer===0?18:layer===1?8:3)+rand()*(layer===0?44:layer===1?21:11);
      x.fillStyle=greens[Math.floor(link*greens.length)];x.beginPath();x.ellipse(X+9*Math.sin(v*21),Y,a,a*(.37+rand()*.68),(rand()-.5)*5,0,Math.PI*2);x.fill();
   }
   if(layer===0){
    for(const [left,branch] of [[94,233],[864,661],[2,121]]){
      x.filter='blur(6px)';x.globalAlpha=.62;x.strokeStyle='#61735a';x.lineWidth=19;x.beginPath();x.moveTo(left+7,594);x.quadraticCurveTo(left+1,260,left-44,10);x.stroke();
      x.lineWidth=9;x.beginPath();x.moveTo(left,395);x.quadraticCurveTo(left+48,262,branch,187);x.stroke();
    }
   }
 }
 x.filter='none';x.globalAlpha=.54;const flare=x.createRadialGradient(505,83,7,505,83,420);flare.addColorStop(0,'#fff6d9ba');flare.addColorStop(1,'#f8ebc800');x.fillStyle=flare;x.fillRect(0,0,960,580);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const mix=T.MathUtils.lerp;
const sat=n=>Math.max(0,Math.min(1,n));
const sdf=(x,y,z,p)=>{const [a,b,c,X,Y,Z]=p;return (Math.hypot((x-a)/X,(y-b)/Y,(z-c)/Z)-1)*Math.min(X,Y,Z)};
function seg(x,y,z,a,b){
 const [ax,ay,az,ar]=a,[bx,by,bz,br]=b;
 const u=bx-ax,v=by-ay,w=(bz-az)*1.20;const qx=x-ax,qy=y-ay,qz=(z-az)*1.20;
 const t=sat((qx*u+qy*v+qz*w)/(u*u+v*v+w*w));return Math.hypot(qx-u*t,qy-v*t,qz-w*t)-mix(ar,br,t);
}
function union(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}
export function buildHand(g){
 const hand=new T.Group();g.add(hand);hand.visible=false;
 const skin=new T.MeshPhysicalMaterial({color:0xc3917d,roughness:.61,metalness:0,sheen:.22,sheenRoughness:.73,sheenColor:0xd4a18b});
 skin.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 skinPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskinPos=position;');
   shader.fragmentShader='varying vec3 skinPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float pores=sin(skinPos.x*211.+sin(skinPos.z*78.))*sin(skinPos.y*177.);
     float flush=0.50+0.5*sin(2.9*skinPos.y+5.*skinPos.x+1.8*skinPos.z);
     diffuseColor.rgb*=.92+.13*flush+.021*pores;
     diffuseColor.rgb+=vec3(.018,.002,.004)*pow(flush,2.);
   `);
 };
 const links=[
 [[.28,-.015,.005,.122],[.30,.28,.011,.098],[.295,.51,.025,.084],[.274,.705,.075,.075]],
 [[.048,.004,.003,.120],[.030,.37,.007,.102],[.015,.627,.028,.089],[.008,.835,.084,.076]],
 [[-.185,-.020,.0,.116],[-.195,.315,.023,.096],[-.215,.522,.063,.084],[-.222,.689,.110,.070]],
 [[-.378,-.090,.001,.094],[-.408,.196,.034,.077],[-.432,.347,.065,.066],[-.432,.463,.12,.055]],
 [[.300,-.515,.10,.152],[.535,-.307,.112,.115],[.633,-.112,.148,.093],[.704,.019,.205,.074]],
 ];
 for(let j=0;j<links.length;j++)for(let k=0;k<links[j].length;k++)links[j][k][3]*=j===4?.88:.83;
 const phalanges=links.flatMap(p=>p.slice(1).map((v,j)=>[p[j],v]));
 const palm=[-.01,-.281,-.017,.408,.463,.145], wrist=[.043,-.794,-.041,.233,.410,.132], thumb=[.264,-.415,.046,.239,.33,.151];
 const N=59,m=new MarchingCubes(N,skin,false,false,23000);m.isolation=0;m.frustumCulled=false;
 // Generate a closed, blended surface once, rather than separate capsule pieces with visible seams.
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=2*i/N-1,y=2*j/N-1,z=2*k/N-1;
   let d=union(union(sdf(x,y,z,palm),sdf(x,y,z,wrist),.12),sdf(x,y,z,thumb),.13);
   for(const [a,b] of phalanges)d=union(d,seg(x,y,z,a,b),.047);
   m.field[k*N*N+j*N+i]=-d;
 }
 m.update();hand.add(m);
 const cuff=new T.Mesh(new T.CylinderGeometry(.252,.321,1.04,36,8,false),new T.MeshStandardMaterial({color:0x6c625b,roughness:.92}));
 cuff.position.set(.045,-1.345,-.056);cuff.scale.z=.62;hand.add(cuff);
 const sleeveEdge=new T.Mesh(new T.TorusGeometry(.239,.014,12,44),new T.MeshStandardMaterial({color:0x86786f,roughness:.81}));
 sleeveEdge.rotation.x=Math.PI/2;sleeveEdge.scale.y=.63;sleeveEdge.position.set(.045,-.838,-.054);hand.add(sleeveEdge);
 const nail=new T.MeshStandardMaterial({color:0xb99188,roughness:.39,metalness:.0});
 for(const finger of links){
  const [x,y,z,r]=finger.at(-1),prev=finger.at(-2);
  const n=new T.Mesh(new T.SphereGeometry(1,26,16),nail);
  n.scale.set(r*.69,r*.98,.010);n.position.set(x,y-r*.52,z+r*.72);n.rotation.z=Math.atan2(prev[0]-x,y-prev[1]);n.rotation.x=-.19;hand.add(n);
 }
 const ring=new T.Group();ring.position.set(-.192,.226,.012);ring.rotation.z=.032;hand.add(ring);
 const silver=new T.MeshPhysicalMaterial({color:0xd3d8de,metalness:.59,roughness:.25,clearcoat:.46,clearcoatRoughness:.26,emissive:0x9ba8bc,emissiveIntensity:.33});
 const trim=new T.MeshStandardMaterial({color:0xf5f8ff,metalness:.43,roughness:.24,emissive:0xbbc9dc,emissiveIntensity:.28});
 function circle(rad,tube,dy,m){
  const q=new T.Mesh(new T.TorusGeometry(rad,tube,19,72),m);
  q.rotation.x=Math.PI/2;q.scale.y=.88;q.position.y=dy;ring.add(q);
 }
 circle(.085,.017,0,silver);circle(.086,.008,-.016,trim);circle(.086,.008,.016,trim);
 const glow=new T.PointLight(0xecf4ff,8.2,5.9,2);glow.position.set(.12,.58,1.24);hand.add(glow);
 return {hand,ring,glow};
}
