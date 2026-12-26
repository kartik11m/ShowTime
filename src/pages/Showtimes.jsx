import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clock, Scale } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { artwork, fallbackImage } from '../lib/artwork'
import { filterTimes, joinSchedule, localDay } from '../lib/planner'
import isoTimeFormat from '../lib/isoTimeFormat'
import {WaitButton} from '../components/SocialPulse'

export default function Showtimes(){
  const {shows,screenings,catalogState,fetchShows}=useAppContext()
  const [params,setParams]=useSearchParams()
  const [now,setNow]=useState(Date.now)
  const [after,setAfter]=useState('')
  const [before,setBefore]=useState('')
  const [party,setParty]=useState('')
  useEffect(()=>{
    window.scrollTo({top:0,behavior:'instant'})
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return ()=>clearInterval(timer)
  },[])
  const film=params.get('movie') || ''
  const rows=joinSchedule(shows,screenings)
  const dates=[...new Set(rows.filter(r=>r.start>now && (!film || film===r.movieId)).map(r=>localDay(r.start)))]
  const day=dates.includes(params.get('day')) ? params.get('day') : dates[0]
  const visible=filterTimes(rows,{day,after,before,party,film},now)
  function clear(){
    setAfter(''); setBefore(''); setParty(''); setParams({}, {replace:true})
  }
  return <main className="planner">
    <header><h1>Showtimes</h1><Link to="/compare"><Scale size={18}/>Compare films</Link></header>
    {catalogState==='loading' ? <p role="status">Checking screenings…</p> :
      !rows.some(r=>r.start>now) ? <section className="no-times">
        <Clock size={34}/>
        <h2>{catalogState==='error'?'Showtimes are unavailable':'No screenings scheduled'}</h2>
        <button onClick={fetchShows}>Check again</button><Link to="/movies">Browse films</Link>
      </section> : <>
        <div className="days">{dates.map(date=>{
          const d=new Date(date+'T12:00:00')
          return <button key={date} aria-pressed={date===day} onClick={()=>setParams({movie:film,day:date},{replace:true})}>
            {date===localDay(now)?'Today':d.toLocaleDateString(undefined,{weekday:'short'})}
            <b>{d.toLocaleDateString(undefined,{day:'numeric',month:'short'})}</b>
          </button>
        })}</div>
        <div className="finder schedule-filter">
          <label>Film<select aria-label="Film" value={film} onChange={e=>setParams({movie:e.target.value,day:day||''},{replace:true})}>
            <option value="">All films</option>{shows.map(m=><option key={m._id} value={m._id}>{m.title}</option>)}
          </select></label>
          <label>Starts at or after<input type="time" value={after} onChange={e=>setAfter(e.target.value)}/></label>
          <label>Ends by<input type="time" value={before} onChange={e=>setBefore(e.target.value)}/></label>
          <label>Seats needed<select aria-label="Seats needed" value={party} onChange={e=>setParty(e.target.value)}>
            <option value="">Any</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
          </select></label>
          <button onClick={clear}>Reset</button>
        </div>
        <p className="schedule-note">Local times · End estimates exclude trailers and breaks. Seats may be separate. <button onClick={fetchShows}>Refresh</button></p>
        {!visible.length && <p>No matching screenings. <button onClick={clear}>Clear all filters</button></p>}
        {visible.map(r=><article key={r.showId} className="show-row">
          <img alt="" loading="lazy" src={artwork(r.movie.poster_path,'w185')} onError={fallbackImage}/>
          <div><h2><Link to={'/movies/'+r.movieId}>{r.movie.title}</Link></h2>
            <p>{r.movie.genres.slice(0,2).map(g=>g.name).join(' / ')}</p></div>
          <div><b>{isoTimeFormat(r.start)}</b><p>Ends ~{isoTimeFormat(r.end)}{localDay(r.end)!==day?' next day':''}</p></div>
          <div><b>{import.meta.env.VITE_CURRENCY}{Number(r.price).toFixed(2)}</b><p>{r.remaining} seats left</p></div>
          {r.remaining>0 ? <Link className="ticket-link" to={'/movies/'+r.movieId+'/'+new Date(r.start).toISOString().slice(0,10)}
            state={{showId:r.showId,fromSchedule:true}}>Seats <ArrowRight size={16}/></Link> : <WaitButton show={r.showId}/>}
        </article>)}
      </>}
  </main>
}
