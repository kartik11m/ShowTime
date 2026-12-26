// Adapted from immersive-ticket-booking-experience by Bhavya Chaurasia (MIT).
// See THIRD_PARTY_NOTICES.txt.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js'
import {seats as inventory} from './seats'
export function createHall(canvas,onPick,onHover,onFailure){
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
const phone=matchMedia('(max-width: 600px)').matches
renderer.setPixelRatio(Math.min(devicePixelRatio,phone?1:1.25))
renderer.toneMapping=THREE.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
const scene=new THREE.Scene()
scene.background=new THREE.Color(0x08060d)
scene.fog=new THREE.FogExp2(0x100917,.014)
const pmrem=new THREE.PMREMGenerator(renderer)
const env=new RoomEnvironment()
const envMap=pmrem.fromScene(env,.04)
scene.environment=envMap.texture
scene.environmentIntensity=.08
env.dispose()
const camera=new THREE.PerspectiveCamera(52,1,.05,100)
const PITCH=1,REC_PITCH=1
const rows=Array.from({length:10},(_,i)=>({id:String.fromCharCode(65+i),y:i*.24,z:6.2+i*1.36,depth:1.36,blocks:[]}))
const seats=inventory.map((s,i)=>{
 const row=rows[Math.floor(i/9)],bi=i%3,block=Math.floor(i%9/3)
 const seat={...s,z:row.z+s.x*s.x*.008,row,bi,block,cat:Math.floor(i/9)>6?'recliner':Math.floor(i/9)>2?'prime':'classic',
 rec:Math.floor(i/9)>6,yaw:Math.atan2(s.x,row.z+.6)}
 return seat
})
rows.forEach(row=>{row.blocks=[0,1,2].map(b=>seats.filter(s=>s.row===row&&s.block===b));row.seats=row.blocks.flat()})
const state={sel:[],hoverGroup:[]}
/* ---------- procedural textures ---------- */
function noiseCanvas(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = fn(x, y); const i = (y*size + x) * 4;
    img.data[i] = img.data[i+1] = img.data[i+2] = v; img.data[i+3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function tex(c, rx, ry, srgb=false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// woven fabric
const fabricC = noiseCanvas(256, (x, y) => {
  const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 30 : 0;
  return 120 + weave + (Math.random() * 60 - 30);
});
const fabricBump = tex(fabricC, 3, 3);
// carpet
const carpetC = noiseCanvas(512, () => 52 + Math.random()*16);
const carpetMap = tex(carpetC, 6, 6, true);
const carpetBump = tex(carpetC, 6, 6);
// acoustic wall felt
const feltC = noiseCanvas(256, () => 90 + Math.random()*40);
const feltBump = tex(feltC, 6, 6);

/* ---------- materials ---------- */
const M = {
  seat: new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.92, metalness:0, bumpMap:fabricBump, bumpScale:0.25 }),
  arm:  new THREE.MeshStandardMaterial({ color:0x121214, roughness:0.55, metalness:0.1 }),
  metal:new THREE.MeshStandardMaterial({ color:0x2a2a2e, roughness:0.35, metalness:0.9 }),
  carpet:new THREE.MeshStandardMaterial({ color:0x2a2a30, map:carpetMap, roughness:1 }),
  riser:new THREE.MeshStandardMaterial({ color:0x1b1b1f, map:carpetMap, roughness:1 }),
  wall: new THREE.MeshStandardMaterial({ color:0x15151a, roughness:0.95, bumpMap:feltBump, bumpScale:1.5 }),
  wallPanel: new THREE.MeshStandardMaterial({ color:0x1e1d22, roughness:0.9, bumpMap:feltBump, bumpScale:1.2 }),
  ceil: new THREE.MeshStandardMaterial({ color:0x0a0a0c, roughness:0.95 }),
  stage:new THREE.MeshStandardMaterial({ color:0x1a1a1d, roughness:0.38, metalness:0.2 }),
  mask: new THREE.MeshStandardMaterial({ color:0x020202, roughness:1 }),
  led:  new THREE.MeshStandardMaterial({ color:0x000000, emissive:0xffd9a8, emissiveIntensity:0.9 }),
  down: new THREE.MeshStandardMaterial({ color:0x000000, emissive:0xfff1dc, emissiveIntensity:1.2 }),
  step: new THREE.MeshStandardMaterial({ color:0x000000, emissive:0xffc27a, emissiveIntensity:0.8 }),
  exit: new THREE.MeshStandardMaterial({ color:0x000000, emissive:0x22ff88, emissiveIntensity:1.2 }),
};

/* ---------- room geometry ---------- */
const lastRow = rows[rows.length-1];
const ROOM = { w: 17, h: 8.6, back: lastRow.z + 2.6 };
const add = (geo, mat, x, y, z, opts={}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry; if (opts.rx) m.rotation.x = opts.rx;
  m.receiveShadow = opts.recv !== false; m.castShadow = !!opts.cast;
  scene.add(m); return m;
};
// floor
add(new THREE.PlaneGeometry(ROOM.w, ROOM.back + 2), M.carpet, 0, 0, ROOM.back/2 - 1, { rx:-Math.PI/2 });
// ceiling
add(new THREE.PlaneGeometry(ROOM.w, ROOM.back + 2), M.ceil, 0, ROOM.h, ROOM.back/2 - 1, { rx:Math.PI/2 });
// front wall + back wall
add(new THREE.PlaneGeometry(ROOM.w, ROOM.h), M.mask, 0, ROOM.h/2, -0.6);
add(new THREE.PlaneGeometry(ROOM.w, ROOM.h), M.wall, 0, ROOM.h/2, ROOM.back, { ry:Math.PI });
// side walls with acoustic panels and LED strips
for (const side of [-1, 1]) {
  const x = side * ROOM.w/2;
  add(new THREE.PlaneGeometry(ROOM.back + 1, ROOM.h), M.wall, x, ROOM.h/2, ROOM.back/2 - 0.5, { ry: -side*Math.PI/2 });
  // panels
  const pg = new THREE.BoxGeometry(0.08, 1, 1);
  for (let z = 0.4; z < ROOM.back - 0.4; z += 1.25) {
    const p = add(pg, M.wallPanel, x - side*0.05, 0, z + 0.6);
    p.scale.set(1, ROOM.h - 1.2, 1.15); p.position.y = ROOM.h/2 + 0.2;
  }
  // vertical LED strips (front section, taper as in the reference)
  const sg = new THREE.BoxGeometry(0.035, 1, 0.035);
  for (let i = 0; i < 9; i++) {
    const z = 0.9 + i * 0.95;
    const top = ROOM.h - 0.5 - i * 0.28;
    const bottom = 0.15 + Math.max(0, i - 4) * 0.25;
    const s = add(sg, M.led, x - side*0.12, (top + bottom)/2, z, { recv:false });
    s.scale.y = top - bottom;
  }
  // warm wash from strips
  const wash = new THREE.RectAreaLight(0xffcf9a, 0.25, 8.6, ROOM.h - 1);
  wash.position.set(x - side*0.15, ROOM.h/2, 4.7);
  wash.lookAt(0, ROOM.h/2, 4.7);
  scene.add(wash);
  // exit sign near back
  add(new THREE.BoxGeometry(0.04, 0.18, 0.5), M.exit, x - side*0.1, 2.8, ROOM.back - 1.2, { recv:false });
}

// stage under screen
const STAGE_D = 2.6;
add(new THREE.BoxGeometry(ROOM.w - 0.4, 0.75, STAGE_D), M.stage, 0, 0.375, -0.6 + STAGE_D/2, { cast:false });
add(new THREE.BoxGeometry(ROOM.w - 0.4, 0.02, 0.02), M.step, 0, 0.74, -0.6 + STAGE_D, { recv:false });

// screen
const SCR = { w: 15.4, h: 6.5, y: 4.5, z: -0.45 }; // near wall-to-wall, IMAX-style
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 1280; screenCanvas.height = 720;
const sctx = screenCanvas.getContext('2d');
sctx.fillStyle = '#050505'; sctx.fillRect(0,0,1280,720);
sctx.fillStyle='#21132d';sctx.fillRect(0,0,1280,720)
const grad=sctx.createLinearGradient(0,0,1280,720);grad.addColorStop(0,'#8b294e');grad.addColorStop(.5,'#391d59');grad.addColorStop(1,'#112b4c')
sctx.fillStyle=grad;sctx.fillRect(0,0,1280,720)
sctx.fillStyle='#ffe4b8';sctx.textAlign='center';sctx.font='bold 92px sans-serif';sctx.fillText('ShowTime',640,360)
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
screenTex.minFilter = THREE.LinearFilter;
// very slight curve for realism
const screenGeo = new THREE.PlaneGeometry(SCR.w, SCR.h, 48, 1);
{ const p = screenGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, (x*x) * 0.012); } p.needsUpdate = true; screenGeo.computeVertexNormals(); }
const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped:false, color: new THREE.Color(1.15,1.15,1.15) });
add(screenGeo, screenMat, 0, SCR.y, SCR.z, { recv:false });
// black masking frame
for (const [w,h,x,y] of [[SCR.w+1.2,0.35,0,SCR.y+SCR.h/2+0.17],[SCR.w+1.2,0.3,0,SCR.y-SCR.h/2-0.15],[0.4,SCR.h,SCR.w/2+0.38,SCR.y],[0.4,SCR.h,-SCR.w/2-0.38,SCR.y]])
  add(new THREE.BoxGeometry(w, h, 0.1), M.mask, x, y, SCR.z + 0.25);
// light cast by the screen (colour follows the film)
const screenLight = new THREE.RectAreaLight(0x9fdc9f, 5, SCR.w, SCR.h);
screenLight.position.set(0, SCR.y, SCR.z + 0.1);
screenLight.lookAt(0, SCR.y, 10);
scene.add(screenLight);

// ceiling downlights
const discG = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 48);
const ringG = new THREE.TorusGeometry(0.1, 0.015, 12, 48);
const downs = [];
for (const z of [3.2, 7.5, 11.5, 15.5]) for (const x of [-4.8, -1.6, 1.6, 4.8]) {
  if (z === 3.2 && Math.abs(x) < 2) continue;
  add(discG, M.down, x, ROOM.h - 0.01, z, { recv:false });
  add(ringG, M.metal, x, ROOM.h - 0.02, z, { rx:Math.PI/2, recv:false });
  downs.push([x, z]);
}
// a few real spotlights (dimmed, "show mode")
const spots = [];
[[-4.8,7.5],[4.8,7.5],[-1.6,11.5],[1.6,11.5],[-4.8,15.5],[4.8,15.5]].forEach(([x,z]) => {
  const s = new THREE.SpotLight(0xffe6c4, 3, 0, 0.42, 0.9, 2);
  s.position.set(x, ROOM.h - 0.05, z);
  s.target.position.set(x, 0, z + 0.3);
  s.castShadow = false;
  s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.radius = 4;
  scene.add(s, s.target); spots.push(s);
});
scene.add(new THREE.HemisphereLight(0x1a1a24, 0x080806, 0.06));

/* ---------- risers & aisle lights ---------- */
rows.forEach((row, r) => {
  if (row.y > 0) {
    const g = new THREE.BoxGeometry(ROOM.w - 0.02, row.y, (r === rows.length-1 ? ROOM.back - row.z + row.depth/2 : row.depth) + 0.02);
    const zc = r === rows.length-1 ? (row.z - row.depth/2 + ROOM.back)/2 : row.z;
    add(g, M.riser, 0, row.y/2, zc);
    // top carpet
    add(new THREE.PlaneGeometry(ROOM.w - 0.02, g.parameters.depth), M.carpet, 0, row.y + 0.002, zc, { rx:-Math.PI/2 });
  }
  // step lights at each aisle on riser front edge
  const xs = [];
  for (let b = 0; b < row.blocks.length - 1; b++) {
    const a = row.blocks[b][row.blocks[b].length-1], c = row.blocks[b+1][0];
    xs.push((a.x + c.x)/2);
  }
  xs.forEach(x => {
    if (row.y > 0) add(new THREE.BoxGeometry(0.6, 0.02, 0.02), M.step, x, row.y - 0.05, row.z - row.depth/2 - 0.005, { recv:false });
  });
});

/* ---------- seats (instanced) ---------- */
const seatParts = {
  cushion: new RoundedBoxGeometry(0.54, 0.15, 0.52, 3, 0.06),
  back:    new RoundedBoxGeometry(0.56, 0.8, 0.15, 3, 0.07),
  head:    new RoundedBoxGeometry(0.46, 0.2, 0.11, 3, 0.05),
  arm:     new RoundedBoxGeometry(0.08, 0.08, 0.58, 2, 0.035),
  post:    new THREE.BoxGeometry(0.06, 0.55, 0.36),
  recCush: new RoundedBoxGeometry(0.66, 0.24, 0.62, 3, 0.09),
  recBack: new RoundedBoxGeometry(0.68, 0.9, 0.26, 3, 0.1),
  recFoot: new RoundedBoxGeometry(0.62, 0.36, 0.14, 3, 0.06),
  recArm:  new RoundedBoxGeometry(0.13, 0.42, 0.8, 3, 0.05),
};
const std = seats.filter(s => !s.rec), rec = seats.filter(s => s.rec);
function inst(geo, mat, n, cast=true) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
}
const I = {
  cushion: inst(seatParts.cushion, M.seat, std.length),
  back:    inst(seatParts.back, M.seat, std.length),
  head:    inst(seatParts.head, M.seat, std.length),
  arm:     inst(seatParts.arm, M.arm, std.length + 6),
  post:    inst(seatParts.post, M.metal, std.length + 6),
  rCush:   inst(seatParts.recCush, M.seat, rec.length),
  rBack:   inst(seatParts.recBack, M.seat, rec.length),
  rFoot:   inst(seatParts.recFoot, M.seat, rec.length),
  rArm:    inst(seatParts.recArm, M.arm, rec.length + 6),
};
const base = new THREE.Matrix4(), local = new THREE.Matrix4(), out = new THREE.Matrix4();
const q = new THREE.Quaternion(), eul = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1,1,1);
function put(mesh, i, s, lx, ly, lz, rx=0) {
  base.compose(v3.set(s.x, s.y, s.z), q.setFromEuler(eul.set(0, s.yaw, 0)), one);
  local.compose(v3.set(lx, ly, lz), q.setFromEuler(eul.set(rx, 0, 0)), one);
  out.multiplyMatrices(base, local); mesh.setMatrixAt(i, out);
}
let ai = 0, ri = 0;
std.forEach((s, i) => {
  s.k = i;
  put(I.cushion, i, s, 0, 0.47, -0.04, -0.04);
  put(I.back, i, s, 0, 0.92, 0.27, 0.2);
  put(I.head, i, s, 0, 1.33, 0.36, 0.2);
  put(I.arm, ai, s, -PITCH/2, 0.66, 0.02); put(I.post, ai, s, -PITCH/2, 0.3, 0.05); ai++;
  const blk = s.row.blocks[s.block];
  if (s.bi === blk.length - 1) { put(I.arm, ai, s, PITCH/2, 0.66, 0.02); put(I.post, ai, s, PITCH/2, 0.3, 0.05); ai++; }
});
I.arm.count = I.post.count = ai;
rec.forEach((s, i) => {
  s.k = i;
  put(I.rCush, i, s, 0, 0.42, -0.02);
  put(I.rBack, i, s, 0, 0.9, 0.36, 0.14);
  put(I.rFoot, i, s, 0, 0.24, -0.36);
  put(I.rArm, ri++, s, -REC_PITCH/2 + 0.02, 0.4, 0.04);
  const blk = s.row.blocks[s.block];
  if (s.bi === blk.length - 1) put(I.rArm, ri++, s, REC_PITCH/2 - 0.02, 0.4, 0.04);
});
I.rArm.count = ri;

const COL = {
  classic: new THREE.Color(0x9b2543), prime: new THREE.Color(0xb52a4d), recliner: new THREE.Color(0xd44759),
  sel: new THREE.Color(0xffb94f), hov: new THREE.Color(0x8c8a95), taken: null,
};
function paintSeats() {
  const hoverSet = new Set((state.hoverGroup || []).map(s => s.id));
  const selSet = new Set(state.sel);
  const c = new THREE.Color();
  seats.forEach(s => {
    c.copy(COL[s.cat]);
    if (occupied.includes(s.id)) c.set(0x45414c);
    else if (selSet.has(s.id)) c.copy(COL.sel);
    else if (hoverSet.has(s.id)) c.setRGB(1.3, 1.35, 1.3); // soft lift, reads clearly from the overview
    const parts = s.rec ? [I.rCush, I.rBack, I.rFoot] : [I.cushion, I.back, I.head];
    parts.forEach(m => m.setColorAt(s.k, c));
  });
  [I.cushion, I.back, I.head, I.rCush, I.rBack, I.rFoot].forEach(m => m.instanceColor && (m.instanceColor.needsUpdate = true));
}



let selected=[],occupied=[],view=null,angle=0,zoom=1,rotation=0,lastReset=0
let videoMap
let screenObject=null,htmlRenderer=null
let videoFrame=0,videoTimer=0,videoSource=null,lastVideoPaint=0
const avatars=new Map()
let frame=0,disposed=false,last=performance.now(),drag=null,yaw=0,pitch=0,tyaw=0,tpitch=0
const pos=new THREE.Vector3(0,8,ROOM.back),look=new THREE.Vector3(0,3,3),goal=new THREE.Vector3(),aim=new THREE.Vector3()
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const center=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(0,1,0)
function eye(s){return new THREE.Vector3(s.x,s.y+1.6,s.z+.12)}
function framed(e){
 const dir=(x,y)=>new THREE.Vector3(x,y,-.45+x*x*.012).sub(e).normalize()
 const h=dir(-7.7,4.5).add(dir(7.7,4.5)).normalize()
 const v=dir(0,7.75).add(dir(0,1.25)).normalize()
 return e.clone().add(new THREE.Vector3(h.x,v.y,h.z).normalize().multiplyScalar(10))
}
function draw(now){
 frame=0
 if(disposed)return
 const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now
 const k=reduced.matches?1:1-Math.exp(-dt*4)
 const s=seats.find(s=>s.id===view)
 if(s){
   goal.copy(eye(s));aim.copy(framed(goal));camera.fov+=(50-camera.fov)*k
 }else{
   const a=angle+rotation
   goal.set(Math.sin(a)*8/zoom,7.1/zoom+2,ROOM.back+3/zoom)
   aim.set(0,2.5,4)
   camera.fov+=(54-camera.fov)*k
 }
 pos.lerp(goal,k);look.lerp(aim,k)
 camera.position.copy(pos)
 yaw+=(tyaw-yaw)*k;pitch+=(tpitch-pitch)*k
 center.copy(look);forward.subVectors(center,pos).normalize()
 forward.applyAxisAngle(up,-yaw)
 right.crossVectors(forward,up).normalize()
 forward.applyAxisAngle(right,-pitch)
 camera.lookAt(center.copy(pos).add(forward))
 camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 if(htmlRenderer&&screenObject)htmlRenderer.render(scene,camera)
 const moving=pos.distanceTo(goal)+look.distanceTo(aim)+Math.abs(yaw-tyaw)+
   Math.abs(pitch-tpitch)+Math.abs(camera.fov-(s?50:54))>.002
 if(moving)request()
 // Browsers without video-frame callbacks need a throttled playback loop.
 if(videoSource&&!videoSource.paused&&!videoSource.ended&&!videoSource.requestVideoFrameCallback&&!videoTimer){
   videoTimer=setTimeout(()=>{videoTimer=0;request()},40)
 }
}
function request(){
 if(!frame&&!disposed)frame=requestAnimationFrame(draw)
}
function stopVideoFrames(){
 clearTimeout(videoTimer);videoTimer=0
 if(videoFrame&&videoSource?.cancelVideoFrameCallback)videoSource.cancelVideoFrameCallback(videoFrame)
 if(videoSource){
   for(const event of ['play','pause','seeked','loadeddata','ended'])videoSource.removeEventListener(event,request)
 }
 videoFrame=0
 videoSource=null
}
function watchVideo(video){
 stopVideoFrames()
 videoSource=video||null
 if(!videoSource)return
 for(const event of ['play','pause','seeked','loadeddata','ended'])videoSource.addEventListener(event,request)
 if(videoSource.requestVideoFrameCallback){
   const tick=()=>{
     if(disposed||videoSource!==video)return
     const now=performance.now()
     if(now-lastVideoPaint>=30){lastVideoPaint=now;request()}
     videoFrame=video.requestVideoFrameCallback(tick)
   }
   videoFrame=video.requestVideoFrameCallback(tick)
 }
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 htmlRenderer?.setSize(w,h)
 request()
}
const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
function hit(e){
 const r=canvas.getBoundingClientRect()
 pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
 ray.setFromCamera(pointer,camera)
 const hits=ray.intersectObjects([I.cushion,I.back,I.head,I.rCush,I.rBack,I.rFoot],false)
 if(!hits.length)return null
 const h=hits[0],isRec=[I.rCush,I.rBack,I.rFoot].includes(h.object)
 return (isRec?rec:std)[h.instanceId]?.id||null
}
function hover(id){
 if((state.hoverGroup[0]?.id||null)===id)return
 state.hoverGroup=id?[seats.find(s=>s.id===id)]:[]
 onHover(id);paintSeats();request()
}
function down(e){
 if(!e.isPrimary||e.button!==0)return
 drag={x:e.clientX,y:e.clientY,yaw:tyaw,pitch:tpitch,moved:false}
 canvas.setPointerCapture(e.pointerId)
}
function move(e){
 if(!e.isPrimary)return
 if(!drag){if(!view)hover(hit(e));return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.moved=true
 if(drag.moved){
   if(view){tyaw=THREE.MathUtils.clamp(drag.yaw+dx*.0035,-1.1,1.1);tpitch=THREE.MathUtils.clamp(drag.pitch+dy*.0025,-.5,.45)}
   else rotation=THREE.MathUtils.clamp(rotation-dx*.004,-.65,.65)
   request()
 }
}
function end(e){
 if(drag&&!drag.moved&&!view){const id=hit(e);if(id&&!occupied.includes(id))onPick(id)}
 drag=null
}
canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move)
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
canvas.addEventListener('webglcontextlost',onFailure)
paintSeats();request()
return {
 attachScreen(element){
   if(screenObject){scene.remove(screenObject);screenObject.element.remove();screenObject=null}
   if(!element)return
   if(!htmlRenderer){
     htmlRenderer=new CSS3DRenderer()
     Object.assign(htmlRenderer.domElement.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'hidden'})
     canvas.parentElement.appendChild(htmlRenderer.domElement)
     htmlRenderer.setSize(canvas.clientWidth,canvas.clientHeight)
   }
   screenObject=new CSS3DObject(element)
   element.style.pointerEvents='none'
   screenObject.position.set(0,4.5,.32)
   screenObject.scale.set(15.4/1280,6.5/720,1)
   scene.add(screenObject)
   // YouTube's iframe API needs a connected element when the player is created.
   htmlRenderer.render(scene,camera)
 },
 showScreen(visible){if(screenObject)screenObject.visible=visible},
 update(s){
   selected=s.selected||[];occupied=s.occupied||[]
   const audience=s.audience||[]
   for(const [id,mesh] of avatars)mesh.visible=audience.some(a=>a.virtualSeat===id)
   for(const member of audience){
     const spot=seats.find(p=>p.id===member.virtualSeat)
     if(!spot)continue
     let avatar=avatars.get(spot.id)
     if(!avatar){
       avatar=new THREE.Group()
       const head=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),new THREE.MeshStandardMaterial({color:0xffd4b2}))
       const body=new THREE.Mesh(new THREE.CapsuleGeometry(.23,.25,6,12),new THREE.MeshStandardMaterial({color:member.color||0xff6688}))
       head.position.y=1.55;body.position.y=1.03
       avatar.add(head,body);scene.add(avatar);avatars.set(spot.id,avatar)
     }
     avatar.position.set(spot.x,spot.y,spot.z)
     avatar.visible=true
   }
   if(s.projection!==videoMap?.image){
     watchVideo(s.projection)
     videoMap?.dispose()
     videoMap=s.projection?new THREE.VideoTexture(s.projection):undefined
     if(videoMap)videoMap.colorSpace=THREE.SRGBColorSpace
     screenMat.map=videoMap||screenTex
     screenMat.needsUpdate=true
   }
   state.sel=selected
   if(view!==s.view){view=s.view;tyaw=tpitch=yaw=pitch=0}
   angle=s.angle||0;zoom=s.zoom||1
   if(lastReset!==s.rotationReset){rotation=0;tyaw=tpitch=0;lastReset=s.rotationReset}
   paintSeats()
   request()
 },
 dispose(){
   stopVideoFrames()
   htmlRenderer?.domElement.remove()
   videoMap?.dispose()
   disposed=true;cancelAnimationFrame(frame);observer.disconnect()
   canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move)
   canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end)
   canvas.removeEventListener('webglcontextlost',onFailure)
   const resources=new Set()
   scene.traverse(n=>{if(n.geometry)resources.add(n.geometry);if(n.material)resources.add(n.material);if(n.isInstancedMesh)n.dispose()})
   resources.forEach(r=>r.dispose())
   ;[fabricBump,carpetMap,carpetBump,feltBump,screenTex,envMap].forEach(t=>t.dispose())
   pmrem.dispose();renderer.dispose()
 }
}
}

