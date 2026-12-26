import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { seats } from './seats'

export function createHall(canvas, onPick, onHover, onFailure) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  const scene = new T.Scene()
  scene.background = new T.Color(0x090a11)
  const camera = new T.PerspectiveCamera(44,1,.045,100)
  const unit = new T.BoxGeometry()
  const surfaces = new Map()
  function box(x,y,z,w,h,d,color,lit=false) {
    const key = color + ':' + lit
    if (!surfaces.has(key)) surfaces.set(key,lit ? new T.MeshBasicMaterial({color}) :
      new T.MeshStandardMaterial({color,roughness:.84}))
    const mesh = new T.Mesh(unit,surfaces.get(key))
    mesh.scale.set(w,h,d)
    mesh.position.set(x,y,z)
    scene.add(mesh)
    return mesh
  }
  scene.add(new T.HemisphereLight(0xfff3f2,0x504365,1.55))
  const wash = new T.DirectionalLight(0xffdae2,2.1)
  wash.position.set(-4,9,5)
  scene.add(wash)
  const projector = new T.PointLight(0xaaccff,130,23)
  projector.position.set(0,5,-6)
  scene.add(projector)
  box(0,-.18,1,15,.3,21,0x151521)
  box(0,4,-8.3,15,9,.3,0x16131e)
  box(0,4.1,-8,12.5,6.2,.22,0x03050a)
  const screen = box(0,4.1,-7.86,12,5.8,.04,0xdbeaff,true)
  const graphic = document.createElement('canvas')
  graphic.width=1024
  graphic.height=496
  const ctx=graphic.getContext('2d')
  const light=ctx.createRadialGradient(510,225,30,510,225,600)
  light.addColorStop(0,'#f3f7ff')
  light.addColorStop(1,'#7c95b6')
  ctx.fillStyle=light
  ctx.fillRect(0,0,1024,496)
  ctx.fillStyle='#223047'
  ctx.font='bold 72px sans-serif'
  ctx.textAlign='center'
  ctx.fillText('ShowTime',512,268)
  const texture=new T.CanvasTexture(graphic)
  texture.colorSpace=T.SRGBColorSpace
  screen.material.map=texture
  // Illuminated screen surround and aisle strips give the hall a clear depth cue.
  const glow=new T.MeshBasicMaterial({color:0xffb65f})
  function trim(x,y,z,w,h,d){
    const strip=new T.Mesh(unit,glow)
    strip.position.set(x,y,z)
    strip.scale.set(w,h,d)
    scene.add(strip)
  }
  for(const x of [-6.22,6.22]) trim(x,4.1,-7.72,.045,6.13,.045)
  for(const y of [1.05,7.15]) trim(0,y,-7.72,12.45,.045,.045)
  const bounce=new T.PointLight(0x78aaff,45,17)
  bounce.position.set(0,4,-6)
  scene.add(bounce)
  let videoMap
  const avatars=[]
  function audience(state){
    if(state.projection!==videoMap?.image){
      videoMap?.dispose()
      videoMap=state.projection?new T.VideoTexture(state.projection):undefined
      if(videoMap)videoMap.colorSpace=T.SRGBColorSpace
      screen.material.map=videoMap||texture
      screen.material.color.set(videoMap?0xffffff:0xdbeaff)
      screen.material.needsUpdate=true
    }
    avatars.forEach(a=>{a.visible=false})
    state.audience?.forEach(({virtualSeat,color},i)=>{
      const seat=seats.find(s=>s.id===virtualSeat)
      if(!seat||seat.id===state.view)return
      if(!avatars[i]){
        const avatar=new T.Group()
        const head=new T.Mesh(new T.SphereGeometry(.21,18,12),new T.MeshStandardMaterial({color:0xffd4b2}))
        const body=new T.Mesh(new T.CapsuleGeometry(.24,.26,6,12),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35}))
        head.position.y=1.39
        body.position.y=.91
        avatar.add(head,body)
        scene.add(avatar)
        avatars[i]=avatar
      }
      avatars[i].position.set(seat.x,seat.y,seat.z-.11)
      avatars[i].visible=true
    })
  }
  for (const side of [-1,1]) {
    for(let i=0;i<12;i++){
      const z=-7.3+i*1.58
      box(side*7,4,z,.26,9,1.53,i%2 ? 0x391525 : 0x291524)
      box(side*6.85,4.7,z,.05,2.7,.037,0xff8569,true)
    }
  }
  const markers=[]
  for (let row=0;row<10;row++) {
    const {y,z}=seats[row*9]
    const label=document.createElement("canvas")
    label.width=label.height=64
    const pen=label.getContext("2d")
    pen.font="bold 52px sans-serif"
    pen.textAlign="center"
    pen.fillStyle="#e0dbe9"
    pen.fillText(String.fromCharCode(65+row),32,51)
    const map=new T.CanvasTexture(label)
    map.colorSpace=T.SRGBColorSpace
    markers.push(map)
    const marker=new T.Sprite(new T.SpriteMaterial({map}))
    marker.position.set(-6.22,y+.56,z)
    marker.scale.setScalar(.68)
    scene.add(marker)
    box(0,y-.15,z,13.7,.3,1.36,0x23202e)
    for(const side of [-1,1]) {
      box(side*2,y+.01,z-.58,.47,.025,.05,0xffb469,true)
      box(side*6.28,y+.01,z-.58,.28,.025,.05,0xffb469,true)
    }
  }

  // Each upholstered part is one draw call for the entire hall.
  const upholstery=[]
  function part(w,h,d,x,y,z,color,angle=0) {
    const geometry=new RoundedBoxGeometry(w,h,d,2,.065)
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:color || 0xffffff}),seats.length)
    seats.forEach((seat,i)=>{
      const matrix=new T.Matrix4().makeRotationX(angle)
      matrix.setPosition(seat.x+x,seat.y+y,seat.z+z)
      mesh.setMatrixAt(i,matrix)
    })
    scene.add(mesh)
    if(!color) upholstery.push(mesh)
  }
  part(.61,.39,.55,0,.21,0,0x11111a)
  part(.73,.19,.68,0,.46,-.06)
  part(.78,.93,.21,0,.8,.27,null,.09)
  part(.63,.24,.12,0,1.09,.145)
  for(const side of [-1,1]) part(.115,.18,.69,side*.413,.65,0,0x292738)

  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const aim=new T.Vector3(), eye=new T.Vector3(), target=new T.Vector3()
  let frame, previous=0, view=null, zoom=1, rotation=0, selected=[], occupied=[], hovered=null
  let fov=44, drag=null, first=true, angle=0
  function draw(now) {
    frame=0
    const t=reduced.matches ? 1 : 1-Math.exp(-Math.min(64,now-previous)/115)
    previous=now
    camera.position.lerp(eye,t)
    aim.lerp(target,t)
    camera.fov+=(fov-camera.fov)*t
    camera.lookAt(aim)
    camera.updateProjectionMatrix()
    if(videoMap){
      const video=videoMap.image
      const ratio=video.videoWidth/video.videoHeight||12/5.8
      screen.scale.set(Math.min(12,ratio*5.8),Math.min(5.8,12/ratio),.04)
      request()
    }else screen.scale.set(12,5.8,.04)
    renderer.render(scene,camera)
    if(camera.position.distanceTo(eye)+aim.distanceTo(target)+Math.abs(camera.fov-fov)>.002) request()
  }
  function request() {
    if(!frame) frame=requestAnimationFrame(draw)
  }
  function compose() {
    const seat=seats.find(s=>s.id===view)
    if(seat) {
      eye.set(seat.x,seat.y+1.28,seat.z-.06)
      target.set(seat.x*.35,4.1,-7.86)
      fov=Math.max(64,T.MathUtils.radToDeg(2*Math.atan(1.28/camera.aspect)))
    } else {
      fov=44
      target.set(0,1.65,2.7)
      const axis=new T.Vector3(Math.sin(rotation+angle)*.63,.78,Math.cos(rotation+angle)*.63).normalize()
      const right=new T.Vector3().crossVectors(camera.up,axis).normalize()
      const up=new T.Vector3().crossVectors(axis,right)
      let distance=0
      for(const point of [...seats, {x:0,y:6,z:-8}]) {
        const v=new T.Vector3(point.x,point.y+.75,point.z).sub(target)
        const extent=Math.max((Math.abs(v.dot(right))+.85)/camera.aspect,Math.abs(v.dot(up))+.92)
        distance=Math.max(distance,v.dot(axis)+extent/Math.tan(Math.PI*44/360))
      }
      eye.copy(target).addScaledVector(axis,distance/zoom)
    }
    if(first){
      first=false
      camera.position.copy(eye).add(new T.Vector3(0,2,3))
      aim.copy(target)
    }
    request()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    compose()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function paint(){
    seats.forEach(({id},i)=>{
      const color=new T.Color(occupied.includes(id) ? 0x474858 : selected.includes(id) ?
        0xffb338 : hovered===id ? 0xff8094 : 0xc32348)
      upholstery.forEach(mesh=>mesh.setColorAt(i,color))
    })
    upholstery.forEach(mesh=>{mesh.instanceColor.needsUpdate=true})
    request()
  }
  const ray=new T.Raycaster()
  function pick(e) {
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
    const hit=ray.intersectObjects(upholstery,false)[0]
    return hit ? seats[hit.instanceId].id : null
  }
  function highlight(id){
    if(id===hovered) return
    hovered=id
    canvas.style.cursor=id ? 'pointer' : 'grab'
    onHover(id)
    paint()
  }
  canvas.onpointerdown=e=>{
    if(view || !e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,start:rotation,moved:false}
  }
  canvas.onpointermove=e=>{
    if(view || !e.isPrimary) return
    if(!drag) return highlight(pick(e))
    const dx=e.clientX-drag.x
    if(Math.hypot(dx,e.clientY-drag.y)>5) drag.moved=true
    if(drag.moved){
      highlight(null)
      rotation=T.MathUtils.clamp(drag.start-dx*.004,-.6,.6)
      compose()
    }
  }
  canvas.onpointerup=e=>{
    if(!drag || !e.isPrimary) return
    if(!drag.moved){
      const id=pick(e)
      if(id && !occupied.includes(id)) onPick(id)
    }
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerleave=()=>highlight(null)
  canvas.addEventListener('webglcontextlost',onFailure)
  return {
    update(state){
      angle=state.angle||0
      audience(state)
      selected=state.selected
      occupied=state.occupied
      view=state.view
      zoom=state.zoom
      if(view) highlight(null)
      scene.children.forEach(node=>{if(node.isSprite) node.visible=!view})
      rotation=state.rotationReset !== this.lastReset ? 0 : rotation
      this.lastReset=state.rotationReset
      paint()
      compose()
    },
    dispose(){
      videoMap?.dispose()
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',onFailure)
      canvas.onpointerdown=canvas.onpointerup=canvas.onpointermove=canvas.onpointercancel=canvas.onpointerleave=null
      const resources=new Set()
      scene.traverse(node=>{
        if(node.isSprite) resources.add(node.material)
        if(!node.isMesh) return
        if(node.isInstancedMesh) node.dispose()
        resources.add(node.geometry)
        resources.add(node.material)
      })
      resources.forEach(item=>item.dispose())
      markers.forEach(map=>map.dispose())
      texture.dispose()
      renderer.dispose()
    }
  }
}
