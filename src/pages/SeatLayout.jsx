import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Eye, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import isoTimeFormat from '../lib/isoTimeFormat'
import { seats } from '../lib/seats'
import Auditorium from '../components/Auditorium'
import TicketCheckout from '../components/TicketCheckout'
import {SeatGuide} from '../components/PlanTools'
import './seats.css'

const demoTaken=['A3','A4','B6','C5','C6','D1','D2','E7','F3','F4','H8','J5']
const demoTime={showId:'sample'}

export default function SeatLayout({preview=false}) {
  const {id,date}=useParams()
  return <Room key={id+date} id={id} date={date} preview={preview}/>
}

function Room({id,date,preview}) {
  const {state}=useLocation()
  const {axios,user,getToken}=useAppContext()
  const [movie,setMovie]=useState(()=>preview ? dummyShowsData.find(m=>String(m._id)===id) : null)
  const [times,setTimes]=useState([])
  const [time,setTime]=useState(preview ? demoTime : null)
  const [occupied,setOccupied]=useState(preview ? demoTaken : null)
  const [selected,setSelected]=useState([])
  const [view,setView]=useState(null)
  const [mode,setMode]=useState('3D')
  const [failed,setFailed]=useState(false)
  const [error,setError]=useState('')
  const [retry,setRetry]=useState(0)
  const [sending,setSending]=useState(false)
  const room=useRef(null)
  useEffect(()=>{
    if(view) room.current?.scrollIntoView({block:"start"})
  },[view])
  const back=(preview ? '/preview/' : '/movies/')+id
  const fallback=useCallback(()=>{
    setFailed(true)
    setMode('2D')
    setView(null)
  },[])

  useEffect(()=>{
    window.scrollTo({top:0,behavior:'instant'})
    if(preview || time) return
    const controller=new AbortController()
    axios.get('/api/show/'+id,{signal:controller.signal,timeout:10000}).then(({data})=>{
      if(controller.signal.aborted) return
      if(!data.success || !data.movie) throw new Error()
      const items=[...(data.dateTime?.[date] || [])].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))
      setMovie(data.movie)
      setTimes(items)
      const requested=items.find(i=>i.showId===state?.showId)
      if(!items.length) setError('No screenings left on this date.')
      else if(state?.showId && !requested) setError('This screening is no longer available. Select another time.')
      else setTime(requested || items[0])
    }).catch(()=>{if(!controller.signal.aborted) setError('Cannot load screenings.')})
    return ()=>controller.abort()
  },[axios,id,date,preview,time,retry,state?.showId])

  useEffect(()=>{
    if(preview || !time) return
    const controller=new AbortController()
    let loaded=false
    const check=()=>axios.post('/api/booking/seats/'+time.showId,{}, {signal:controller.signal,timeout:9000})
      .then(({data})=>{
        if(controller.signal.aborted) return
        if(!data.success && data.message==='Screening unavailable'){
          setError('Screening cancelled. Select another time.')
          setSelected([])
          return
        }
        if(!data.success || !Array.isArray(data.occupiedSeats)) throw new Error()
        loaded=true
        setOccupied(data.occupiedSeats)
        setSelected(prev=>prev.some(s=>data.occupiedSeats.includes(s))?prev.filter(s=>!data.occupiedSeats.includes(s)):prev)
      }).catch(()=>{if(!loaded && !controller.signal.aborted) setError('Cannot check seat availability.')})
    check()
    const timer=setInterval(()=>{if(!document.hidden && loaded) check()},10000)
    return ()=>{controller.abort();clearInterval(timer)}
  },[axios,preview,time,retry])

  useEffect(()=>{
    const escape=e=>{if(e.key==='Escape') setView(null)}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[])

  function changeTime(item){
    if(item===time || sending) return
    setTime(item)
    setOccupied(null)
    setError('')
    setSelected([])
    setView(null)
  }
  function pick(seat){
    if(!occupied || sending || view) return
    if(occupied.includes(seat)) return toast('Seat '+seat+' is taken')
    if(!selected.includes(seat) && selected.length>=5) return toast('Choose up to five seats',{id:'seat-limit'})
    setSelected(old=>old.includes(seat) ? old.filter(s=>s!==seat) : [...old,seat])
  }
  async function checkout(extras){
    if(preview || sending || !selected.length || !occupied || !time) return
    if(!user) return toast.error('Sign in to book tickets')
    setSending(true)
    try {
      const {data}=await axios.post('/api/booking/create',{showId:time.showId,expectedTime:time.time,expectedPrice:time.price,selectedSeats:selected,...extras},
        {headers:{Authorization:'Bearer '+await getToken()}})
      if(data.success && data.url) {
        window.location.assign(data.url)
        return
      }
      toast.error(data.message || 'Booking unavailable')
      setOccupied(null)
      setSelected([])
      setView(null)
      setRetry(n=>n+1)
    } catch {
      toast.error('Could not confirm booking. Check My Bookings before retrying.')
    }
    setSending(false)
  }
  return <main className={state?.lobby?'booking lobby-arrival':'booking'}>
    {state?.lobby && <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <Link className="return-link" state={{tray:state.tray}} to={'/explore?room=screen&pick='+id+(time?.showId?'&show='+time.showId:'')}><ArrowLeft size={16}/>Cinema lobby</Link>
      {state.tray && <Link to="/snacks" state={{snack:state.tray}}>Order {state.tray.size} {state.tray.flavor} popcorn →</Link>}
    </div>}
    {state?.fromSchedule ? <Link className="return-link" to={'/showtimes?movie='+id}><ArrowLeft size={16}/>Showtimes</Link> :
      <Link className="return-link" to={back}><ArrowLeft size={16}/>Film details</Link>}
    <header>
      <div><h1>{movie?.title || 'Select seats'}</h1>
        <p>{preview ? 'Demo auditorium · No reservations' : new Date(date+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</p>
      </div>
      <div className="show-times">{times.map(item=>
        <button key={item.showId} disabled={sending} aria-pressed={time===item} onClick={()=>changeTime(item)}>{isoTimeFormat(item.time)}</button>)}</div>
    </header>
    {error ? <p role="alert">{error} <button className="underline" onClick={()=>{setError('');setRetry(n=>n+1)}}>Retry</button></p> :
      !occupied ? <p role="status">Checking availability…</p> :
      <section ref={room} className="room">
        <div className="room-head">
          <h2>{view ? 'View from '+view : 'Choose seats'}</h2>
          {view ? <button className="leave-view" onClick={()=>setView(null)}><ArrowLeft size={16}/>Seat map</button> :
            <div className="map-switch">{['3D','2D'].map(label=>
              <button key={label} disabled={failed && label==='3D'} aria-pressed={mode===label} onClick={()=>setMode(label)}>{label}</button>)}</div>}
        </div>
        {!view&&!sending&&<SeatGuide key={time.showId} show={!preview&&time.showId} taken={occupied} select={setSelected}/>}
        {failed && <p role="status">3D is unavailable on this device. Select seats on the 2D map.</p>}
        {mode==='3D' ? <Auditorium movieId={!preview?id:null} selected={selected} occupied={occupied} view={view} onPick={pick} onFailure={fallback}/> :
          <div className="seat-plan">
            <div>Screen</div>
            <div className="seat-grid">{seats.map(({id})=>
              <button key={id} disabled={occupied.includes(id) || sending} aria-pressed={selected.includes(id)}
                onClick={()=>pick(id)}>{id}</button>)}</div>
          </div>}
        <div className="legend">{view ? 'Approximate sightline based on a simulated auditorium.' :
          <><span>Available</span><span>Selected</span><span>Taken</span></>}</div>
        <div className="booking-bar">
          <div><strong aria-live="polite">{selected.length} / 5 selected</strong>
            <div className="seat-chips">{selected.map(s=>
              <button key={s} disabled={sending} aria-label={view ? 'View from '+s : 'Remove '+s}
                aria-pressed={view===s} onClick={()=>view ? setView(s) : pick(s)}>
                {s}{!view && <X size={13}/>}</button>)}</div>
          </div>
          <div className="booking-actions">
            {!failed && !view && <button disabled={!selected.length} onClick={()=>{setMode('3D');setView(selected.at(-1))}}>
              <Eye size={17}/>View from seat</button>}
            {preview && selected.length>0 && <Link className="ticket-link" to={back+'/ticket'} state={{seats:selected}}>Preview ticket</Link>}
            {!preview && <TicketCheckout key={time?.showId} seats={selected} price={time?.price}
              busy={sending} checkout={checkout} lobby={state?.tray}/>}
          </div>
        </div>
        {view && selected.length>1 && <p>Choose a seat number to compare views.</p>}
      </section>}
  </main>
}
