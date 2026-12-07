// 3D drink models for the hero and the product viewer (three.js, procedural, no image files needed).
// Pinned to three@0.128.0: this is the exact version the preview was tested with.
// @ts-nocheck: written against the r128 API in plain JS style.
import * as THREE from "three";
const $unused = null;
const lathe=(pts,seg=72)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const MAT={glass:()=>new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.03,metalness:0,clearcoat:1,clearcoatRoughness:.04,side:THREE.DoubleSide,depthWrite:false}),
 ceramic:()=>new THREE.MeshStandardMaterial({color:0xfffaf1,roughness:.22,metalness:0,side:THREE.DoubleSide}),
 gold:()=>new THREE.MeshStandardMaterial({color:0xc9a24a,roughness:.25,metalness:1}),
 cream:()=>new THREE.MeshStandardMaterial({color:0xfff1d6,roughness:.55,metalness:0})};
function ctex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const gradTex=st=>ctex(4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);st.forEach(([o,c])=>gr.addColorStop(o,c));g.fillStyle=gr;g.fillRect(0,0,w,h)});
function mkEnv(R){const t=ctex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#fff8e6");gr.addColorStop(.5,"#d8c19a");gr.addColorStop(1,"#4a2e1a");g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle="#fff";g.fillRect(70,36,110,60);g.fillRect(340,24,130,46);g.fillStyle="#f0d98f";g.fillRect(250,60,40,90)});t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);const e=pm.fromEquirectangular(t).texture;pm.dispose();return e}
export function bean(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshStandardMaterial({color:0x5b3319,roughness:.45}));m.scale.set(.7,1,.52);g.add(m);const c=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({color:0x24130a,roughness:.7}));c.scale.set(.07,.92,.5);c.position.z=.07;g.add(c);return g}
function glassDrink(o){const g=new THREE.Group(),{H,rb,rt}=o;
 const sh=new THREE.Mesh(lathe([[0,0],[rb*.9,0],[rb,.06],[rt,H],[rt-.04,H],[rb-.05,.2],[0,.2]]),MAT.glass());sh.renderOrder=4;
 const h=H-.45,ro=y=>rb+(rt-rb)*(y/H)-.07;
 const liq=new THREE.Mesh(new THREE.CylinderGeometry(ro(.2+h),ro(.2),h,56),new THREE.MeshStandardMaterial({map:gradTex(o.st),roughness:.28}));liq.position.y=.2+h/2;g.add(liq);
 if(o.ice)[[-.16,.8,.12,.3],[.2,1.35,-.1,.9],[-.1,1.9,.14,1.4],[.22,.45,-.05,2],[-.2,2.35,-.08,.6]].forEach(([x,y,z,r],i)=>{if(y>H-.4)return;const c=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,.4),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.5,roughness:.05,clearcoat:1,depthWrite:false}));c.position.set(x,y,z);c.rotation.set(r,r*1.7,r*.6);c.renderOrder=3;g.add(c)});
 if(o.straw){const s=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,H+.9,16),MAT.gold());s.position.set(.12,H/2+.3,0);s.rotation.z=-.1;g.add(s)}
 if(o.cream){[[.62,.24],[.5,.2],[.36,.17]].forEach(([r,t],i)=>{const c=new THREE.Mesh(new THREE.TorusGeometry(r,t,24,48),MAT.cream());c.rotation.x=Math.PI/2;c.position.y=H-.12+i*.27;g.add(c)});const cone=new THREE.Mesh(new THREE.SphereGeometry(.2,24,16),MAT.cream());cone.scale.set(1,1.3,1);cone.position.y=H+.82;g.add(cone);const tip=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),MAT.cream());tip.position.set(.04,H+1.12,0);g.add(tip);
  const dr=new THREE.Mesh(new THREE.TorusGeometry(.5,.035,12,60),new THREE.MeshStandardMaterial({color:0xb8742f,roughness:.3}));dr.rotation.x=Math.PI/2;dr.position.y=H+.02;g.add(dr)}
 if(o.orange){const sl=new THREE.Group(),tx=ctex(256,256,(c,w,h)=>{c.fillStyle="#f4a53a";c.fillRect(0,0,w,h);c.fillStyle="#fff3d6";c.beginPath();c.arc(128,128,112,0,7);c.fill();c.fillStyle="#f7b94d";for(let i=0;i<10;i++){c.beginPath();c.moveTo(128,128);c.arc(128,128,102,i*.628+.05,i*.628+.58);c.closePath();c.fill()}});
  const d=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.07,40),[new THREE.MeshStandardMaterial({color:0xf4a53a}),new THREE.MeshStandardMaterial({map:tx}),new THREE.MeshStandardMaterial({map:tx})]);sl.add(d);sl.position.set(.62,H-.05,0);sl.rotation.set(1.1,0,.9);g.add(sl);
  for(let i=0;i<3;i++){const lf=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),new THREE.MeshStandardMaterial({color:0x2f7a3e,roughness:.5}));lf.scale.set(1,.15,.6);lf.position.set(-.2+i*.1,H+.05+i*.08,.12-i*.1);lf.rotation.set(.3*i,i,.4);g.add(lf)}}
 if(o.bolt){const s=new THREE.Shape();[[.3,1],[-.4,0],[-.05,0],[-.3,-1],[.45,.1],[.05,.1]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const b=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3}),MAT.gold());b.scale.setScalar(.5);b.position.set(0,H*.5,rt*.82);g.add(b)}
 g.add(sh);return g}
function hotCup(tea){const g=new THREE.Group();
 g.add(new THREE.Mesh(lathe([[0,0],[1.1,0],[1.7,.07],[1.78,.15],[1.6,.13],[.95,.1],[0,.1]]),MAT.ceramic()));
 const cup=new THREE.Mesh(lathe([[0,.1],[.42,.1],[.62,.24],[1,1.2],[1.08,1.26],[.98,1.24],[.66,.34],[0,.34]]),MAT.ceramic());g.add(cup);
 const art=ctex(256,256,(c,w,h)=>{const r=c.createRadialGradient(128,128,10,128,128,128);r.addColorStop(0,"#8a5a34");r.addColorStop(1,"#4a2a18");c.fillStyle=r;c.fillRect(0,0,w,h);c.fillStyle="#f4e3c6";c.beginPath();c.moveTo(128,196);c.bezierCurveTo(52,140,70,60,128,98);c.bezierCurveTo(186,60,204,140,128,196);c.fill();c.strokeStyle="#f4e3c6";c.lineWidth=8;c.beginPath();c.arc(128,128,112,0,7);c.stroke()});
 const cf=new THREE.Mesh(new THREE.CircleGeometry(.97,56),new THREE.MeshStandardMaterial({map:art,roughness:.35}));cf.rotation.x=-Math.PI/2;cf.position.y=1.08;g.add(cf);
 const hd=new THREE.Mesh(new THREE.TorusGeometry(.36,.09,18,36,Math.PI*1.25),MAT.ceramic());hd.position.set(1.02,.72,0);hd.rotation.z=-Math.PI*.62;g.add(hd);return g}
function teaGlass(){const g=glassDrink({H:1.8,rb:.68,rt:.9,st:[[0,"#e8a24e"],[1,"#8a3f17"]]});
 g.add(new THREE.Mesh(lathe([[0,-.1],[1.1,-.1],[1.7,-.03],[1.76,.04],[1.6,.02],[.95,0],[0,0]]),MAT.ceramic()));g.position.y=.1;
 [[.1,-.2],[-.12,.15]].forEach(([x,r],i)=>{const s=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.5,12),new THREE.MeshStandardMaterial({color:0x8a4b24,roughness:.7}));s.position.set(x,1.3,.05*i);s.rotation.z=r;g.add(s)});return g}
export function tone(g){g.traverse(o=>{const m=o.material;if(m&&"envMapIntensity" in m)m.envMapIntensity=m.map?.18:m.transparent&&m.opacity<.6?.9:.45});return g}
export function build(k){const g=tone(build0(k));if(k==="hot"||k==="tea"&&0)g.userData.elev=1.5;return g}
function build0(k){const base={H:2.9,rb:.52,rt:.84};
 if(k==="hot")return hotCup();if(k==="tea")return teaGlass();
 if(k==="iced")return glassDrink({...base,ice:1,straw:1,st:[[0,"#f3e3c8"],[.25,"#e0c08c"],[.5,"#b9824f"],[.8,"#4a2a18"],[1,"#2e1a10"]]});
 if(k==="swirl")return glassDrink({...base,ice:1,straw:1,cream:1,st:[[0,"#fff3dc"],[.2,"#e2b576"],[.55,"#b9753d"],[1,"#5a3420"]]});
 if(k==="mock")return glassDrink({...base,ice:1,straw:1,orange:1,st:[[0,"#fff0c2"],[.4,"#f2c35c"],[1,"#e58a3a"]]});
 return glassDrink({...base,ice:1,bolt:1,st:[[0,"#f7d98a"],[.45,"#d98a2b"],[1,"#7a2f12"]]})}
export function makeStage(R){const scene=new THREE.Scene();scene.environment=mkEnv(R);const cam=new THREE.PerspectiveCamera(26,1,.1,100);
 scene.add(new THREE.HemisphereLight(0xfff3dc,0x3b2416,.4));const key=new THREE.DirectionalLight(0xfff0d0,1.5);key.position.set(3,6,5);scene.add(key);const rim=new THREE.DirectionalLight(0xf0d98f,1.2);rim.position.set(-5,3,-4);scene.add(rim);
 const sc=ctex(128,128,(c,w,h)=>{const r=c.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,"rgba(40,22,10,.55)");r.addColorStop(1,"rgba(40,22,10,0)");c.fillStyle=r;c.fillRect(0,0,w,h)});
 return{scene,cam,fit(g,pad=1.2){const b=new THREE.Box3().setFromObject(g),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),t=Math.tan(cam.fov*Math.PI/360);cam.position.set(0,c.y+s.y*(g.userData.elev??.16),Math.max(s.y/(2*t),s.x/(2*t*cam.aspect))*pad+s.z/2);cam.lookAt(0,c.y,0)},
  shadow(w=3.6){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w),new THREE.MeshBasicMaterial({map:sc,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.005;scene.add(m);return m}}}
export function newR(opts){const R=new THREE.WebGLRenderer({antialias:true,alpha:true,...opts});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.setClearColor(0,0);return R}
