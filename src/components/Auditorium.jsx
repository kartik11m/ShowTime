import {useEffect,useRef,useState} from 'react'
import {Eye,Maximize,Minimize,ChevronLeft,ChevronRight,RotateCcw} from 'lucide-react'
import {seats} from '../lib/seats'
import ScreenTrailer from './ScreenTrailer'
import '../pages/seatCinema.css'

function verdict(id){
 const s=seats.find(s=>s.id===id)
 if(!s)return null
 const distance=8+s.z+2
 const angle=Math.round(Math.abs(Math.atan2(s.x,distance))*180/Math.PI)
 return {angle,label:distance<12?'Close to screen':angle>18?'Side angle':distance>19?'Back row':'Sweet spot'}
}
function LiveSeatPreview({id,projection}){
 const canvas=useRef(null),scene=useRef(null)
 const [ready,setReady]=useState(false)
 useEffect(()=>{
   let stopped=false
   import('../lib/referenceHall').then(({createHall})=>{
     if(stopped)return
     try{scene.current=createHall(canvas.current,()=>{},()=>{},()=>{});setReady(true)}catch{/* Main scene remains usable. */}
   })
   return ()=>{stopped=true;scene.current?.dispose();scene.current=null}
 },[])
 useEffect(()=>{scene.current?.update({view:id,projection})},[ready,id,projection])
 return <canvas className="reference-mini" ref={canvas} aria-label={'Live view from '+id}/>
}
export default function Auditorium({selected=[],occupied=[],view,onPick,onFailure,audience,projection,movieId}){
 const canvas=useRef(null),panel=useRef(null),hall=useRef(null),failure=useRef(onFailure)
 const [ready,setReady]=useState(false)
 const [hover,setHover]=useState(null)
 const [seat,setSeat]=useState(null)
 const [full,setFull]=useState(false)
 const [angle,setAngle]=useState(0)
 const [reset,setReset]=useState(0)
 const active=view||seat
 const info=verdict(active||hover||selected.at(-1))
 useEffect(()=>{failure.current=onFailure},[onFailure])
 useEffect(()=>{
   let stopped=false
   import('../lib/referenceHall').then(({createHall})=>{
     if(stopped)return
     hall.current=createHall(canvas.current,id=>setSeat(id),setHover,()=>failure.current?.())
     setReady(true)
   }).catch(()=>{if(!stopped)failure.current?.()})
   return ()=>{stopped=true;hall.current?.dispose();hall.current=null}
 },[])
 useEffect(()=>{
   hall.current?.update({selected,occupied,view:active||null,angle,rotationReset:reset,projection,audience})
 },[ready,selected,occupied,active,angle,reset,projection,audience])
 useEffect(()=>{
   const sync=()=>setFull(document.fullscreenElement===panel.current)
   document.addEventListener('fullscreenchange',sync)
   return ()=>document.removeEventListener('fullscreenchange',sync)
 },[])
 const current=seats.findIndex(s=>s.id===active)
 function step(n){
   const next=seats[Math.max(0,Math.min(seats.length-1,current+n))]
   if(!view)setSeat(next.id)
 }
 async function expand(){
   try{if(full)await document.exitFullscreen();else await panel.current.requestFullscreen()}catch{setFull(false)}
 }
 return <div className="reference-cinema" ref={panel} onKeyDown={e=>{
   if(!active)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
   if(e.key==='Escape'&&!view)setSeat(null)
 }}>
   <div className="reference-stage">
    <canvas ref={canvas} aria-label="3D cinema. Choose seats using the seat map below."/>
    {!ready&&<span className="reference-loading">Opening cinema…</span>}
    <div className="reference-brand">SHOWTIME <span> / {active?'Seat view':'Cinema preview'}</span></div>
    <ScreenTrailer key={movieId||'none'} movieId={movieId} hall={ready?hall.current:null} stage={panel}/>
    {ready&&<button className="reference-full" aria-label={full?'Exit fullscreen':'Fullscreen cinema'} onClick={expand}>{full?<Minimize size={19}/>:<Maximize size={19}/>}</button>}
    {active?<div className="reference-controls">
      {!view&&<><button aria-label="Previous seat" disabled={current<=0} onClick={()=>step(-1)}><ChevronLeft size={18}/></button>
      <button aria-label="Next seat" disabled={current>=seats.length-1} onClick={()=>step(1)}><ChevronRight size={18}/></button>
      <button disabled={occupied.includes(active)} onClick={()=>onPick(active)}>{selected.includes(active)?'Remove seat':'Select seat'}</button>
      <button onClick={()=>setSeat(null)}>Back to overview</button></>}
      <button aria-label="Reset view" onClick={()=>setReset(n=>n+1)}><RotateCcw size={17}/></button>
    </div>:<>
      <div className="reference-angles">{[['Left',-.35],['Overview',0],['Right',.35]].map(([label,n])=>
        <button key={label} aria-pressed={angle===n} onClick={()=>setAngle(n)}>{label}</button>)}</div>
    </>}
    <div className="reference-hint">{active?'Drag to look around':'Drag to rotate · Choose a seat below'}</div>
   </div>
   {!view&&<>
    <div className="reference-map-head"><strong>Choose your seats</strong><span>{selected.length} selected</span></div>
    <div className="reference-screen-line">SCREEN</div>
    <div className="reference-map" onMouseLeave={()=>setHover(null)}>
      {Array.from({length:10},(_,r)=><div className="reference-row" key={r}>
       <b>{String.fromCharCode(65+r)}</b>
       {seats.slice(r*9,r*9+9).map((s,i)=><button key={s.id}
        className={(i===3||i===6?' aisle':'')+(occupied.includes(s.id)?' taken':selected.includes(s.id)?' selected':'')}
        aria-label={s.id+(occupied.includes(s.id)?' taken':'')} aria-pressed={selected.includes(s.id)}
        onFocus={()=>setHover(s.id)} onMouseEnter={()=>setHover(s.id)}
        onClick={()=>setSeat(s.id)}>{i+1}</button>)}
      </div>)}
    </div>
    <div className="reference-insight">
     {hover&&!projection&&<LiveSeatPreview id={hover}/>}
     <div><small>{active||hover||selected.at(-1)||'SEAT PREVIEW'}</small>
       <strong>{info?info.label:'Explore the view'}</strong>
       <span>{info?info.angle+'° horizontal angle · Estimated':'Select a seat to fly into its view'}</span></div>
     {!active&&(hover||selected.length>0)&&<button onClick={()=>setSeat(hover||selected.at(-1))}><Eye size={16}/> Preview</button>}
    </div>
   </>}
 </div>
}
