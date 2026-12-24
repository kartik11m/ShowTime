import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'

export default function Auditorium({selected,occupied,view,onPick,onFailure}) {
  const canvas=useRef(null)
  const [hall,setHall]=useState(null)
  const [hover,setHover]=useState(null)
  const [zoom,setZoom]=useState(1)
  const [rotationReset,reset]=useState(0)
  const handler=useRef(onPick)
  useEffect(()=>{ handler.current=onPick },[onPick])
  useEffect(()=>{
    let disposed=false, instance
    import('../lib/auditorium').then(({createHall})=>{
      if(disposed) return
      instance=createHall(canvas.current,id=>handler.current(id),setHover,onFailure)
      setHall(instance)
    }).catch(()=>{if(!disposed) onFailure()})
    return ()=>{disposed=true;instance?.dispose()}
  },[onFailure])
  useEffect(()=>{
    hall?.update({selected,occupied,view,zoom,rotationReset})
  },[hall,selected,occupied,view,zoom,rotationReset])
  return <div className="hall">
    <canvas ref={canvas} aria-label="Interactive auditorium. Use the 2D map for keyboard seat selection."/>
    {!hall && <span className="hall-label">Opening auditorium…</span>}
    {hall && !view && <>
      <div className="camera-tools">
        <button aria-label="Zoom in" disabled={zoom>=1.6} onClick={()=>setZoom(n=>Math.min(1.6,n+.2))}><Plus/></button>
        <button aria-label="Zoom out" disabled={zoom<=1} onClick={()=>setZoom(n=>Math.max(1,n-.2))}><Minus/></button>
        <button aria-label="Reset camera" onClick={()=>{setZoom(1);reset(n=>n+1)}}><RotateCcw/></button>
      </div>
      <span className="hall-label">{hover ? hover + (occupied.includes(hover) ? ' · Taken' : selected.includes(hover) ? ' · Selected' : ' · Available') : 'Drag to rotate · Tap a seat'}</span>
    </>}
    {view && <span className="hall-label">Simulated view · {view}</span>}
  </div>
}
