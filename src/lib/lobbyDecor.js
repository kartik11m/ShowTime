import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function paint(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
}

export function buildLobby(scene,films) {
  const brass=0xc28b48, trim=0xf2bd69, black=0x14121b, wood=0x41212a
  const fixtures=new T.Group()
  scene.add(fixtures)
  const batches=new Map()
  const cube=new T.BoxGeometry()
  const sphere=new T.SphereGeometry(1,12,8)
  const cylinder=new T.CylinderGeometry(1,1,1,20)
  const object=new T.Object3D()
  // Batch stationary architecture by finish, including the individual marquee bulbs.
  function add(geometry,color,x,y,z,w,h,d,lit=false,angle=0) {
    const key=color+':'+lit
    if(!batches.has(key)) batches.set(key,{parts:[],color,lit})
    object.position.set(x,y,z)
    object.rotation.z=angle
    object.scale.set(w,h,d)
    object.updateMatrix()
    batches.get(key).parts.push(geometry.clone().applyMatrix4(object.matrix))
  }
  const box=(...args)=>add(cube,...args)
  const bulb=(x,y,z,r=.035)=>add(sphere,0xffdfa0,x,y,z,r,r,r,true)
  function panel(parent,material,x,y,z,w,h) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  const glow=paint(128,128,ctx=>{
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#ffaf56bb')
    gradient.addColorStop(.27,'#ff82263a')
    gradient.addColorStop(1,'#ff771100')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,128,128)
  })
  glow.transparent=true
  glow.blending=T.AdditiveBlending
  glow.depthWrite=false

  box(0x201923,0,3.6,-.35,24,8,.5)
  box(black,0,7,8,24,.2,22)
  for(let i=-51;i<=51;i++) {
    box(i%2 ? 0x301e29 : 0x21151b,i*.2,2.2,-.05,.17,4.5,.15)
  }
  for(const y of [.12,.28,4.17,4.31,5.99,6.3]){
    box(brass,0,y,.08,21,.055,.19)
  }
  for(const side of [-1,1]) {
    box(wood,side*9.5,3.4,8,.3,7,20)
    for(let i=0;i<37;i++){
      add(cylinder,i%2 ? 0x66142b : 0x831833,side*(7.65+i*.061),3.35,.18,.08,6.7,.12)
    }
    for(let i=0;i<8;i++) {
      const z=1.55*i
      box(black,side*9.25,3.4,z,.3,7,.22)
      box(brass,side*9.07,3.4,z,.04,7,.2)
      box(0xffcc7a,side*9,2.8,z,.1,1.45,.08,true)
    }
    for(let i=0;i<4;i++){
      box(brass,side*(7.32+i*.08),2.4,.15,.047,4.8,.18)
    }
    for(let i=0;i<3;i++){
      box(0xffc584,side*(5.7+i*.26),6.85,6,.045,.05,14,true)
    }
    for(let i=0;i<4;i++){
      const z=3.65+2.15*i
      const x=side*2.18
      add(cylinder,brass,x,.52,z,.044,1,.044)
      add(cylinder,brass,x,.065,z,.24,.13,.24)
      add(cylinder,trim,x,.97,z,.095,.065,.095)
      add(sphere,brass,x,1.09,z,.105,.105,.105)
      if(i<3) {
        const path=new T.CatmullRomCurve3([new T.Vector3(x,.94,z),new T.Vector3(x,.62,z+1.075),new T.Vector3(x,.94,z+2.15)])
        const rope=new T.TubeGeometry(path,20,.051,8,false)
        add(rope,0xb01837,0,0,0,1,1,1)
        rope.dispose()
      }
    }
  }
  // Recessed marquee with a double row of bulbs and stepped wings.
  box(black,0,5.15,.19,10.4,1.55,.58)
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const w=4-i*.52
      box(i===0 ? 0xffc678 : brass,side*(5.2+w/2),5.38-i*.17,.28,w,.07,.11,i===0)
    }
    for(let i=0;i<5;i++){
      box(brass,side*(3.85+.16*i),5.15,.54,.055,1-i*.16,.05)
    }
    for(let i=0;i<7;i++) bulb(side*5.1,4.55+i*.2,.54)
  }
  for(const y of [4.48,5.82]){
    box(brass,0,y,.49,10.4,.048,.09)
    for(let i=-24;i<=24;i++) bulb(i*.206,y,.57,.043)
    panel(fixtures,glow,0,y,.61,16,.64)
  }
  const sign=paint(1536,210,(ctx,w,h)=>{
    ctx.fillStyle='#15131a'
    ctx.fillRect(0,0,w,h)
    ctx.textAlign='center'
    ctx.fillStyle='#ffe3ad'
    ctx.font='bold 161px Georgia'
    ctx.shadowBlur=20
    ctx.shadowColor='#ff8833'
    ctx.fillText('S H O W T I M E',w/2,160)
  })
  const marquee=panel(fixtures,sign,0,5.15,.53,7.2,1)

  const posters=films.map((movie,i)=>{
    const x=(i-(films.length-1)/2)*2.94
    box(black,x,2.29,.15,2.48,3.68,.4)
    box(brass,x,2.28,.37,2.28,3.39,.08)
    box(black,x,2.28,.42,2.19,3.30,.05)
    box(trim,x,.48,.32,2.52,.07,.47)
    box(brass,x,4.08,.36,2.54,.11,.5)
    box(0xffe2a6,x,3.99,.57,1.82,.04,.06,true)
    panel(fixtures,glow,x,3.98,.63,3,.6)
    const label=paint(512,768,(ctx,w,h)=>{
      const gradient=ctx.createLinearGradient(0,0,0,h)
      gradient.addColorStop(0,'#7b2638')
      gradient.addColorStop(1,'#171326')
      ctx.fillStyle=gradient
      ctx.fillRect(0,0,w,h)
      ctx.textAlign='center'
      ctx.fillStyle='#ffe6b7'
      ctx.font='bold 53px Georgia'
      const lines=movie.title.match(/.{1,14}(?:\s|$)|\S+/g) || [movie.title]
      lines.forEach((line,j)=>ctx.fillText(line.trim(),w/2,h/2+(j-(lines.length-1)/2)*67,470))
    })
    const poster=panel(fixtures,label,x,2.28,.47,2.1,3.15)
    poster.userData.index=i
    return poster
  })
  for(let i=0;i<=films.length;i++){
    const x=(i-films.length/2)*2.94
    box(brass,x,2.4,.25,.12,2.24,.18)
    box(0xffde9f,x,2.55,.37,.095,1.28,.11,true)
    panel(fixtures,glow,x,2.55,.44,1.5,3.6)
  }
  for(const {parts,color,lit} of batches.values()){
    const mesh=new T.Mesh(mergeGeometries(parts),lit ? new T.MeshBasicMaterial({color}) :
      new T.MeshStandardMaterial({color,roughness:.44,metalness:color===brass ? .39 : .08}))
    fixtures.add(mesh)
    parts.forEach(part=>part.dispose())
  }
  sphere.dispose()
  cylinder.dispose()
  // The mirrored room shares geometry and materials with the real fixtures.
  const reflection=fixtures.clone()
  reflection.scale.y=-1
  scene.add(reflection)
  const floor=paint(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#10101b'
    ctx.fillRect(0,0,w,h)
    ctx.strokeStyle='#494550'
    ctx.lineWidth=1.5
    for(let x=0;x<w;x+=128) for(let y=0;y<h;y+=128) ctx.strokeRect(x,y,128,128)
  })
  floor.transparent=true
  floor.opacity=.82
  floor.depthWrite=false
  const tile=panel(scene,floor,0,0,8,22,22)
  tile.rotation.x=-Math.PI/2
  const carpet=paint(256,1024,(ctx,w,h)=>{
    ctx.fillStyle='#79132b'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#dda66a'
    for(const x of [4,10,245,251]) ctx.fillRect(x,0,1,h)
    for(let i=0;i<22000;i++){
      ctx.fillStyle=i%2 ? '#0003' : '#fff2'
      ctx.fillRect(Math.random()*w,Math.random()*h,1,1)
    }
  })
  panel(scene,carpet,0,.012,9.2,3.8,14).rotation.x=-Math.PI/2

  const doors=[-1,1].map(side=>{
    const door=new T.Group()
    scene.add(door)
    function piece(x,y,w,h,d,color,z=0){
      const mesh=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:.4}))
      mesh.scale.set(w,h,d)
      mesh.position.set(side*x,y,z)
      door.add(mesh)
    }
    piece(6,3.5,12,7,.2,wood)
    for(const x of [.08,.28,1.8,2,3.8,4,5.8,6]) piece(x,3.4,.046,6.8,.06,brass,.14)
    for(const y of [.45,.58,3.96,4.1]) piece(3,y,6,.042,.045,trim,.14)
    piece(.45,1.6,.09,1.2,.12,trim,.25)
    for(const y of [1.12,2.08]) piece(.45,y,.13,.13,.24,brass,.18)
    door.position.z=11.6
    return door
  })
  return {posters,doors,marquee}
}
