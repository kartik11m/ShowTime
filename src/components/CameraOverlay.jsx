import {useLayoutEffect,useRef,useState} from 'react'
import {Minus,Maximize2,MoveDiagonal2} from 'lucide-react'

const limit=(n,min,max)=>Math.min(max,Math.max(min,n))
export default function CameraOverlay({stream,name='You',slot=0,hidden=false}){
  const mine=slot===0
  const box=useRef(null)
  const video=useRef(null)
  const gesture=useRef(null)
  const [mini,minimize]=useState(false)
  const [pos,setPos]=useState(null)
  const [area,setArea]=useState({w:320,h:240})
  useLayoutEffect(()=>{
    const el=video.current
    el.srcObject=stream
    const resume=()=>{
      if(!document.hidden && el.paused && stream.active) el.play().catch(()=>{})
    }
    document.addEventListener('visibilitychange',resume)
    el.addEventListener('pause',resume)
    stream.getVideoTracks().forEach(track=>track.addEventListener('unmute',resume))
    resume()
    const stage=box.current.parentElement
    const measure=()=>setArea({w:stage.clientWidth-16,h:stage.clientHeight-16})
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(stage)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',resume)
      el.removeEventListener('pause',resume)
      stream.getVideoTracks().forEach(track=>track.removeEventListener('unmute',resume))
      el.srcObject=null
    }
  },[stream])

  const max=Math.min(area.w,area.h*1.15,640)
  const portrait=area.h>area.w
  const size=pos?.size ?? Math.min(.21,area.h*.31/area.w)
  const width=mini?106:limit(area.w*size,128,max)
  const height=mini?38:width*.75
  const left=(pos?.x ?? (slot%2?0:1))*(area.w-width)
  const top=(pos?.y ?? (portrait?[.83,.83,.06,.06,.45]:[.85,.85,.13,.13,.49])[slot])*(area.h-height)
  function place(x,y,w){
    setPos({x:limit(x/Math.max(1,area.w-w),0,1),
      y:limit(y/Math.max(1,area.h-(mini?38:w*.75)),0,1),size:mini?size:w/area.w})
  }
  function start(e){
    if(e.button!==0 || !e.isPrimary || e.target.closest('button')) return
    const corner=e.target.closest('[data-corner]')?.dataset.corner
    gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,left,top,width,corner}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e){
    const g=gesture.current
    if(!g || e.pointerId!==g.id) return
    const dx=e.clientX-g.x,dy=e.clientY-g.y
    if(!g.corner) return place(g.left+dx,g.top+dy,g.width)
    const reverse=g.corner==='start'
    const delta=Math.abs(dx)>Math.abs(dy)?dx:dy/.75
    const room=reverse?Math.min(g.left+g.width,g.top/.75+g.width):Math.min(area.w-g.left,(area.h-g.top)/.75)
    const w=limit(g.width+(reverse?-delta:delta),128,Math.min(max,room))
    const shift=reverse?g.width-w:0
    place(g.left+shift,g.top+shift*.75,w)
  }
  function key(e){
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
    if(e.shiftKey && !mini) place(left,top,limit(width+(dx-dy)*16,128,max))
    else place(left+dx*16,top+dy*16,width)
  }
  return <div ref={box} className="watch-self" hidden={hidden} data-mine={mine} data-mini={mini} tabIndex={0}
    aria-label={name+' camera. Move with arrow keys, resize with Shift and arrows.'}
    title="Drag to move · Drag a corner to resize"
    style={{width,height,left:8+left,top:8+top}}
    onPointerDown={start} onPointerMove={move} onLostPointerCapture={()=>{gesture.current=null}} onKeyDown={key}>
    <video ref={video} muted autoPlay playsInline disablePictureInPicture/>
    <span><b>{name}</b></span>
    <button aria-label={(mini?'Restore camera preview':'Minimize camera preview')+(mine?'':' for '+name)}
      title={mini?'Restore preview':'Minimize preview · camera stays on'} onClick={()=>minimize(!mini)}>
      {mini?<Maximize2 size={15}/>:<Minus size={16}/>}
    </button>
    {!mini && ['start','end'].map(corner=><i key={corner} data-corner={corner}><MoveDiagonal2 size={15}/></i>)}
  </div>
}
