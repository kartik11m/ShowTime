import {useCallback,useState,useEffect} from 'react'
import Auditorium from './Auditorium'
import {seats} from '../lib/seats'

const palette=['#ff677d','#57f6dc','#ffcc60','#9daaff','#ed8dff']
export default function SharedCinema({data,act,stage,presenting}){
 const [open,toggle]=useState(false)
 const [view,look]=useState(false)
 const [failed,fail]=useState(false)
 const [video,setVideo]=useState()
 const fallback=useCallback(()=>fail(true),[])
 useEffect(()=>{
   if(!presenting||!open)return
   const source=stage.current?.querySelector('video:not([hidden])')
   if(!source)return
   const ready=()=>setVideo(source)
   if(source.readyState>=2)ready()
   source.addEventListener('loadeddata',ready)
   return ()=>{source.removeEventListener('loadeddata',ready);setVideo(undefined)}
 },[presenting,open,stage])
 const audience=data.members.map((m,i)=>({...m,color:palette[i]}))
 const mine=audience.find(m=>m.me)?.virtualSeat
 const taken=audience.filter(m=>!m.me&&m.virtualSeat).map(m=>m.virtualSeat)
 function sit(id){
   if(!taken.includes(id)){look(false);act('sit',id||null)}
 }
 return <section className="plan-card">
  <button aria-expanded={open} onClick={()=>toggle(!open)}>{open?'Close auditorium':'Enter shared 3D cinema'}</button>
  {open&&<>
    <p>Virtual seats only · {presenting?'Live presentation':'Join the call below and share a video or screen to project it here.'}</p>
    <div className="plan-row">{audience.map(m=><strong key={m.key} style={{color:m.color}}>● {m.name} · {m.virtualSeat||'Lobby'}</strong>)}</div>
    <select aria-label="Virtual seat" value={mine||''} onChange={e=>sit(e.target.value)}>
      <option value="">Lobby</option>{seats.map(s=><option key={s.id} disabled={taken.includes(s.id)}>{s.id}</option>)}
    </select>
    {mine&&!failed&&<button onClick={()=>look(!view)}>{view?'Show audience':'Watch from '+mine}</button>}
    {failed?<p>3D unavailable. Use the video player below.</p>:<Auditorium selected={mine?[mine]:[]} occupied={taken} view={view?mine:null}
      onPick={sit} onFailure={fallback} audience={audience} projection={video}/>}
  </>}
 </section>
}
