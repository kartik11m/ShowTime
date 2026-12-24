import { buildWing, stations } from './cinemaWing'
import * as T from 'three'
import { buildLobby } from './lobbyDecor'
import { artwork } from './artwork'

const clamp=T.MathUtils.clamp
const ease=t=>t*t*(3-2*t)

export function createLobby(canvas,films,{intro,onSelect,onHover,onReady,onFailure}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65))
  const scene=new T.Scene()
  scene.background=new T.Color(0x090913)
  const camera=new T.PerspectiveCamera(50,1,.04,80)
  const {posters,doors,marquee}=buildLobby(scene,films)
  const wing=buildWing(scene)
  const walk=new T.Vector3()
  let manual=false, yaw=0, heading=0, tilt=0, elevationNow=0, transition=null
  const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
  function free(){
    if(manual) return
    walk.copy(camera.position)
    yaw=heading
    manual=true
  }
  scene.add(new T.HemisphereLight(0xffe6de,0xb1a3c7,1.35))
  const key=new T.DirectionalLight(0xffefd0,1.45)
  key.position.set(3,6,7)
  scene.add(key)
  for(const x of [-6,0,6]) {
    const light=new T.PointLight(0xffac69,28,8)
    light.position.set(x,4.6,2)
    scene.add(light)
  }
  const rim=new T.PointLight(0xffbf82,15,9)
  rim.position.set(0,3,14)
  scene.add(rim)

  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const target=new T.Vector3(), eye=new T.Vector3()
  const ray=new T.Raycaster()
  const loader=new T.TextureLoader()
  const keys=new Set()
  let focus=null, hover=null, drift=0, pitch=0, drag=null
  let disposed=false, frame=0, last=0, start=null, initial=true
  let entering=intro && !reduced.matches
  function moveBy(right,front) {
    walk.x=clamp(walk.x+Math.cos(yaw)*right+Math.sin(yaw)*front,-6.1,6.1)
    walk.z=clamp(walk.z+Math.sin(yaw)*right-Math.cos(yaw)*front,2,16)
  }

  function request(){
    if(!disposed && !frame) frame=requestAnimationFrame(render)
  }
  function endIntro(){
    if(!entering) return
    entering=false
    doors.forEach(door=>door.visible=false)
    onReady()
    request()
  }
  function render(now){
    frame=0
    if(start===null) start=now
    const dt=clamp((now-last)/1000,.001,.06)
    last=now
    if(entering && (now-start>=2350 || reduced.matches)) endIntro()
    const time=entering ? (now-start)/2350 : 1
    const open=ease(clamp(time*1.85,0,1))
    doors.forEach((door,i)=>{
      door.visible=entering
      door.position.x=(i ? 1 : -1)*open*7
    })
    const mobile=camera.aspect<.92
    const distance=clamp(18.4/(camera.aspect*2*Math.tan(Math.PI*camera.fov/360)),8.7,10.7)
    const elapsed=transition ? now-transition.start : 0
    const progress=transition ? clamp(elapsed/1750,0,1) : 0
    const opening=ease(clamp((progress-.23)*2.5,0,1))
    if(keys.size && focus===null && !entering && !transition){
      free()
      yaw+=(Number(keys.has('e'))-Number(keys.has('q')))*dt*1.85
      moveBy((Number(keys.has('d'))-Number(keys.has('a')))*dt*4,
        (Number(keys.has('w'))-Number(keys.has('s')))*dt*4)
    }
    const zone=stations[focus] || (['pulse','pairs'].includes(focus) && stations.arcade)
    if(transition) {
      eye.set(1.2+7.9*ease(clamp((progress-.4)/.6,0,1)),1.8,12)
      target.set(12,1.8,12)
    } else if(zone){
      const z=zone.z+zone.side*(mobile ? 0 : Math.min(2.22,camera.aspect*1.31))
      const depth=mobile ? clamp(5.56/camera.aspect,9.3,13.7) : 7.6
      eye.set(zone.side*(8.8-depth),2.18,z)
      target.set(zone.side*8.8,mobile ? .83 : 2.77,z)
    } else if(focus!==null){
      const x=posters[focus].position.x
      const z=Math.max(mobile ? 5.95 : 5.65,1.65/camera.aspect+.55)
      eye.set(x+(mobile ? 0 : 1.12),2.25,z)
      target.set(x+(mobile ? 0 : Math.min(2.1,camera.aspect*1.24)),mobile ? 1.62 : 2.24,.47)
    } else {
      const travel=ease(clamp((time-.13)/.87,0,1))
      const x=reduced.matches ? 0 : drift*.34
      eye.set(x,1.85+.46*travel,15.4+(distance-15.4)*travel)
      target.set((reduced.matches ? 0 : drift*.62),2.12+.42*travel+(reduced.matches ? 0 : pitch*.2),0)
    }
    if(manual && focus===null && !transition){
      eye.copy(walk)
      target.set(walk.x+Math.sin(yaw)*6,walk.y+tilt,walk.z-Math.cos(yaw)*6)
    }
    const alpha=initial || reduced.matches || entering ? 1 : 1-Math.exp(-dt*(manual ? 13 : 5.7))
    initial=false
    const desired=Math.atan2(target.x-eye.x,eye.z-target.z)
    const elevation=Math.atan2(target.y-eye.y,Math.hypot(target.x-eye.x,target.z-eye.z))
    heading+=turn(heading,desired)*alpha
    elevationNow=T.MathUtils.lerp(elevationNow,elevation,alpha)
    camera.position.lerp(eye,alpha)
    camera.rotation.set(elevationNow,-heading,0,'YXZ')
    const ambient=!reduced.matches && (zone || manual) && !document.hidden
    if(ambient || transition) wing.animate(now,opening)
    let active=entering || keys.size || transition || ambient ||
      camera.position.distanceTo(eye)+Math.abs(turn(heading,desired))+Math.abs(elevationNow-elevation)>.001
    posters.forEach((p,i)=>{
      const brightness=i===focus || i===hover ? 1.32 : focus===null ? 1 : .44
      const next=T.MathUtils.lerp(p.material.color.r,brightness,alpha)
      p.material.color.setScalar(next)
      if(Math.abs(next-brightness)>.005) active=true
    })
    renderer.render(scene,camera)
    if(progress>=1){
      const done=transition.done
      transition=null
      done()
    } else if(active) request()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=clamp(93/camera.aspect,50,62)
    marquee.scale.x=clamp(camera.aspect*1.7,.58,1)
    camera.updateProjectionMatrix()
    request()
  }
  const resizeObserver=new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  resize()
  posters.forEach((poster,i)=>{
    const path=films[i].poster_path
    if(!path) return
    // Keep WebGL's anonymous CORS requests separate from ordinary <img> cache entries.
    function loadPoster(size){
      const url=new URL(artwork(path,size),document.baseURI)
      url.searchParams.set('webgl','1')
      loader.load(url.href,applyPoster,undefined,()=>{
        if(!disposed && size==='w500') loadPoster('w342')
      })
    }
    function applyPoster(texture){
      if(disposed) return texture.dispose()
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      poster.material.map.dispose()
      poster.material.map=texture
      request()
    }
    loadPoster('w500')
  })

  function hit(e){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera)
    let object=ray.intersectObjects([...posters,...wing.targets],true)[0]?.object
    while(object){
      if(object.userData.index!==undefined) return object.userData.index
      if(object.userData.zone) return object.userData.zone
      object=object.parent
    }
    return null
  }
  function highlight(index){
    if(hover===index) return
    hover=index
    canvas.style.cursor=index===null ? 'grab' : 'pointer'
    onHover(index)
    request()
  }
  function down(e){
    if(!e.isPrimary || e.button!==0 || transition) return
    if(entering) return endIntro()
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw:manual?yaw:heading,tilt,moved:false}
  }
  function move(e){
    if(!e.isPrimary || entering) return
    if(drag){
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y
      if(Math.hypot(dx,dy)>6) drag.moved=true
      if(drag.moved && focus===null){
        highlight(null)
        free()
        yaw=drag.yaw-dx*4.8/canvas.clientWidth
        tilt=clamp(drag.tilt+dy*8/canvas.clientHeight,-3.4,3.4)
        request()
      }
    } else if(e.pointerType==='mouse'){
      drift=e.clientX/canvas.clientWidth-.5
      pitch=.5-e.clientY/canvas.clientHeight
      highlight(hit(e))
      request()
    }
  }
  function up(e){
    if(!drag || !e.isPrimary) return
    if(!drag.moved) {
      const id=hit(e)
      if(id!==null || focus!==null) onSelect(id)
    }
    drag=null
  }
  function keyDown(e){
    const k=e.key.toLowerCase()
    if(e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea') || !['a','d','s','w','q','e'].includes(k) || focus!==null || entering) return
    keys.add(k)
    request()
  }
  const keyUp=e=>keys.delete(e.key.toLowerCase())
  const clear=()=>{keys.clear();drag=null;highlight(null)}
  const controller=new AbortController()
  const listen=(node,event,callback)=>node.addEventListener(event,callback,{signal:controller.signal})
  listen(window,'keydown',keyDown)
  listen(window,'keyup',keyUp)
  listen(window,'blur',clear)
  listen(document,'visibilitychange',request)
  listen(canvas,'pointerdown',down)
  listen(canvas,'pointermove',move)
  listen(canvas,'pointerup',up)
  listen(canvas,'pointercancel',clear)
  listen(canvas,'pointerleave',()=>highlight(null))
  listen(canvas,'webglcontextlost',onFailure)
  if(!entering) onReady()
  return {
    skip:endIntro,
    move(key,pressed){
      if(pressed) keys.add(key)
      else keys.delete(key)
      request()
    },
    enter(done){
      if(reduced.matches) return done()
      transition={start:performance.now(),done}
      clear()
      request()
    },
    select(index){
      if(index!==null) endIntro()
      clear()
      if(index===null && typeof focus==='string'){
        manual=false
        free()
        tilt=0
      } else {
        manual=false
        tilt=drift=pitch=0
      }
      focus=index
      request()
    },
    dispose(){
      disposed=true
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      controller.abort()
      const resources=new Set()
      scene.traverse(obj=>{
        if(!obj.isMesh) return
        if(obj.isInstancedMesh) obj.dispose()
        resources.add(obj.geometry)
        resources.add(obj.material)
        if(obj.material.map) resources.add(obj.material.map)
      })
      resources.forEach(item=>item.dispose())
      renderer.dispose()
    }
  }
}
