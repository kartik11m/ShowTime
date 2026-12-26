import {useState} from 'react'
import {rankShows,suggest} from '../lib/groupPlan'
import {WaitButton} from './SocialPulse'
import '../pages/friends.css'

export function SmartPlan({available,shows,data,act,busy,format}){
 const me=data.members.find(m=>m.me)
 const best=rankShows(available,shows,data.members).slice(0,3)
 const local=n=>n?new Date(n-new Date(n).getTimezoneOffset()*60000).toISOString().slice(0,16):''
 return <details className="plan-card"><summary>Smart planner · {data.members.filter(m=>m.plan).length}/{data.members.length} preferences saved</summary>
  <p>Share your limits with the room. We filter by everyone’s budget and availability, then rank by votes and genre matches. Empty fields mean flexible.</p>
  <form className="plan-row" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.target)
    act('plan',{budget:Number(f.get('budget')),genre:f.get('genre'),from:Date.parse(f.get('from'))||null,to:Date.parse(f.get('to'))||null})
  }}>
   <label>Earliest start<input type="datetime-local" name="from" defaultValue={local(me.plan?.from)}/></label>
   <label>Finish by<input type="datetime-local" name="to" defaultValue={local(me.plan?.to)}/></label>
   <label>Max ticket $<input type="number" min=".01" step=".01" name="budget" defaultValue={me.plan?.budget||''}/></label>
   <select aria-label="Genre" name="genre" defaultValue={me.plan?.genre}><option value="">Any genre</option>
   {[...new Set(shows.flatMap(m=>m.genres?.map(g=>g.name||g)||[]))].map(g=><option key={g}>{g}</option>)}</select>
   <button disabled={busy}>Save preferences</button>
  </form>
  <h3>Best fits</h3>
  {!best.length&&<p>No match. Try a wider time window or a higher budget.</p>}
  {best.map(s=><div key={s.showId}><button disabled={busy||me.show===s.showId} onClick={()=>act('pickPlan',s.showId)}>
   {me.show===s.showId?'Voted':'Vote'} · {s.title} · {format(s.time)} · ${s.price} · {s.hits} genre matches</button></div>)}
 </details>
}
export function SeatGuide({taken,select,show}){
 const [count,size]=useState(2)
 const [style,prefer]=useState('Center')
 const [seat,watch]=useState('')
 const block=suggest(taken,count,style)
 return <details className="plan-card">
  <summary>Find seats together & set alerts</summary>
  <select aria-label="Seat count" value={count} onChange={e=>size(Number(e.target.value))}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} seats</option>)}</select>
  <select aria-label="Seat preference" value={style} onChange={e=>prefer(e.target.value)}>{['Center','Aisle','Front','Back'].map(v=><option key={v}>{v}</option>)}</select>
  {block?<button onClick={()=>select(block.ids)}>Select {block.ids.join(' · ')}{block.gaps?' (across aisle)':''}</button>:<p>No matching block available.</p>}
  {show&&taken.length>0&&<div><select aria-label="Alert for seat" value={seat} onChange={e=>watch(e.target.value)}>
   <option value="">Any seat</option>{taken.map(s=><option key={s}>{s}</option>)}</select>
   <WaitButton show={show} seats={seat?[seat]:[]}/><p>In-app alert only. No seat is reserved.</p></div>}
 </details>
}
