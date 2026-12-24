import { createElement, useEffect, useRef, useState } from 'react'
import { Popcorn, X, ArrowRight, Cherry, Gem, Moon, Star, Zap, Music } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'
import isoTimeFormat from '../lib/isoTimeFormat'

import { stops, arcadeGames } from '../lib/stops'

export function Locations({zone,visit}){
  return <nav className="location-bar" aria-label="Cinema destinations">
    {stops.map(([id,label,Icon])=><button key={id}
      aria-pressed={id===(arcadeGames.includes(zone)?'arcade':zone || 'films')}
      onClick={()=>visit(id)}>{createElement(Icon,{size:17})}{label}</button>)}
  </nav>
}

export function WalkPad({hall}){
  return <div className="walk-pad">
    {['w','s'].map(key=><button key={key} aria-label={key==='w'?'Walk forward':'Walk backward'}
      onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId)
        hall.current?.move(key,true)
      }}
      onLostPointerCapture={()=>hall.current?.move(key,false)}>{key==='w'?'↑':'↓'}</button>)}
  </div>
}

function Snacks({tray,setTray}){
  const [flavor,setFlavor]=useState(tray?.flavor || 'Butter')
  const [size,setSize]=useState(tray?.size || 'Regular')
  const saved=tray?.flavor===flavor && tray?.size===size
  return <>
    <div className={'snack-preview '+flavor} key={flavor+size}>
      <Popcorn size={size==='Large'?94:72} strokeWidth={1.4}/>
      {Array.from({length:9},(_,i)=><i key={i} style={{'--x':(i-4)*15+'px','--y':(-30-(i*23)%47)+'px'}}/>)}
    </div>
    <div className="stop-tabs">{['Butter','Caramel','Chili'].map(f=>
      <button key={f} aria-pressed={f===flavor} onClick={()=>setFlavor(f)}>{f}</button>)}</div>
    <div className="stop-tabs">{['Regular','Large'].map(s=>
      <button key={s} aria-pressed={s===size} onClick={()=>setSize(s)}>{s}</button>)}</div>
    <button className="stop-go" onClick={()=>setTray(saved?null:{size,flavor})}>
      {saved?'Remove from tray':tray?'Update tray':'Add to tray'}</button>
    <Link className="stop-go" to="/snacks" state={{snack:{size,flavor}}}>Order snacks & drinks <ArrowRight size={16}/></Link>
    <p role="status">Your popcorn selection is a draft until checkout.</p>
  </>
}

const icons=[Cherry,Gem,Moon,Star,Zap,Music]
function shuffled(){
  const items=[...icons,...icons]
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
}

function Pairs(){
  const [deck,setDeck]=useState(shuffled)
  const [open,setOpen]=useState([])
  const [matched,setMatched]=useState([])
  const [turns,setTurns]=useState(0)
  useEffect(()=>{
    if(open.length!==2) return
    const timer=setTimeout(()=>setOpen([]),780)
    return ()=>clearTimeout(timer)
  },[open])
  function flip(i){
    if(open.length===2 || open.includes(i) || matched.includes(i)) return
    if(open.length===1){
      setTurns(n=>n+1)
      if(deck[open[0]]===deck[i]){
        setMatched([...matched,...open,i])
        setOpen([])
        return
      }
    }
    setOpen([...open,i])
  }
  return <>
    <p role="status">{matched.length===12?'You won!':'Find six matching pairs.'} · {turns} {turns===1?'turn':'turns'}</p>
    <div className="pairs-grid">{deck.map((Icon,i)=>{
      const revealed=open.includes(i)||matched.includes(i)
      const name=['Cherry','Gem','Moon','Star','Lightning','Music'][icons.indexOf(Icon)]
      return <button key={i} aria-label={'Card '+(i+1)+(revealed?' '+name:'')}
        aria-pressed={revealed} disabled={matched.includes(i)} onClick={()=>flip(i)}>
        {revealed?<Icon size={22}/>:'?'}</button>
    })}</div>
    <button className="stop-go" onClick={()=>{setDeck(shuffled());setOpen([]);setMatched([]);setTurns(0)}}>New game</button>
  </>
}

function Pulse(){
  const [running,setRunning]=useState(false)
  const [score,setScore]=useState(0)
  const [remaining,setRemaining]=useState(0)
  const [hit,setHit]=useState(null)
  const meter=useRef(null)
  function play(){
    if(!running){
      setRemaining(5)
      setScore(0)
      setRunning(true)
      setHit(null)
      return
    }
    const bar=meter.current.getBoundingClientRect()
    const marker=meter.current.firstChild.getBoundingClientRect()
    const position=(marker.left+marker.width/2-bar.left)/bar.width
    const points=Math.max(0,100-Math.round(Math.abs(position-.5)*500))
    setScore(s=>s+points)
    setHit(points)
    setRemaining(n=>n-1)
    if(remaining===1) setRunning(false)
  }
  return <>
    <p>Tap when the needle crosses the glowing center. Five attempts, 500 points.</p>
    <div className="pulse-meter" ref={meter}><i className={running?'playing':''}/></div>
    <strong role="status">{score} pts {running?' · '+remaining+' left':hit!==null?' · Final score':''}</strong>
    <button className="stop-go" onClick={play}>{running?'Tap!':hit===null?'Start game':'Play again'}</button>
    {running && hit!==null && <p>{hit?'+'+hit:'Missed! Try again.'}</p>}
  </>
}

function Screenings({zone,movies,live,film,setFilm,show,setShow,visit,enter,tray}){
  const {axios}=useAppContext()
  const [schedule,setSchedule]=useState(null)
  const [reload,retry]=useState(0)
  useEffect(()=>{
    if(!live) return
    const controller=new AbortController()
    const failed=()=>{if(!controller.signal.aborted) setSchedule({film,error:true})}
    axios.get('/api/show/'+film,{signal:controller.signal,timeout:10000}).then(({data})=>{
      if(!data.success) return failed()
      const items=Object.entries(data.dateTime || {}).flatMap(([date,list])=>
        list.map(item=>({...item,date}))).filter(i=>Date.parse(i.time)>Date.now())
        .sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))
      if(!controller.signal.aborted) setSchedule({film,items})
    }).catch(failed)
    return ()=>controller.abort()
  },[film,live,axios,reload])
  const current=schedule?.film===film ? schedule : null
  const chosen=current?.items?.find(i=>i.showId===show) || current?.items?.[0]
  return <>
    <label>Film<select value={film} onChange={e=>{setFilm(e.target.value);setShow(null)}}>
      {movies.map(m=><option key={m._id} value={m._id}>{m.title}</option>)}</select></label>
    {!live ? <p>Demo screening · No reservations</p> : !current ? <p>Loading showtimes…</p> :
      current.error ? <button onClick={()=>{setSchedule(null);retry(n=>n+1)}}>Retry showtimes</button> :
      !chosen ? <p>No upcoming screenings. Choose another film.</p> :
        <label>Showtime<select value={chosen.showId} onChange={e=>setShow(e.target.value)}>
          {current.items.map(i=><option key={i.showId} value={i.showId}>
            {new Date(i.time).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · {isoTimeFormat(i.time)}
          </option>)}</select></label>}
    {tray && <Link to="/snacks" state={{snack:tray}}>Order {tray.size} {tray.flavor.toLowerCase()} popcorn →</Link>}
    <button className="stop-go" disabled={live && !chosen} onClick={()=>{
      if(zone==='tickets'){
        setShow(chosen?.showId)
        visit('screen')
      } else enter(chosen)
    }}>{zone==='tickets'?'Go to auditorium':'Enter auditorium'} <ArrowRight size={16}/></button>
    {zone==='tickets' && <div className="flex flex-wrap gap-x-4">
      <Link to="/showtimes">All showtimes</Link><Link to="/compare">Compare films</Link>
      <Link to="/night">Movie night</Link>
      <Link to="/my-bookings">My tickets</Link>
    </div>}
  </>
}

export default function LobbyStops(props){
  const {zone,visit}=props
  const arcade=zone==='arcade'||arcadeGames.includes(zone)
  return <section className="stop-panel" aria-label="Cinema activity">
    <button className="stop-close" aria-label="Close activity" onClick={()=>visit(null)}><X size={20}/></button>
    <h2>{arcade?'Arcade':zone==='tickets'?'Box office':zone==='screen'?'Auditorium':'Popcorn bar'}</h2>
    {zone==='popcorn' ? <Snacks {...props}/> : arcade ? <>
      <div className="stop-tabs">{arcadeGames.map(game=>
        <button key={game} aria-pressed={zone===game} onClick={()=>visit(game)}>{game==='pulse'?'Pulse':'Pairs'}</button>)}</div>
      {zone==='pairs'?<Pairs/>:zone==='pulse'?<Pulse/>:<p>Pick a cabinet. Test your timing in Pulse or your memory in Pairs.</p>}
    </> : <Screenings {...props}/>}
  </section>
}
