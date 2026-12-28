import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useClerk, useUser } from '@clerk/clerk-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, Copy, Crown, LockKeyhole, Sparkles, Users, X } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import { artwork, fallbackImage } from '../lib/artwork'
import NightSeats from '../components/NightSeats'
import {SmartPlan} from '../components/PlanTools'
import NightChat from '../components/NightChat'
import WatchParty from '../components/WatchParty'
import WatchStage from '../components/WatchStage'
import NightClock from '../components/NightClock'
import './night.css'
import './nightLive.css'

function useNightApi(){
  const {axios,getToken}=useAppContext()
  return useCallback(async(path,body,signal)=>{
    const token=await getToken()
    if(!token) throw new Error('Sign in again to continue.')
    const {data}=await axios({
      url:'/api/'+path,method:body ? 'post':'get',data:body,signal,
      headers:{Authorization:'Bearer '+token},timeout:15000
    })
    if(data.success===false) throw new Error(data.message)
    return data
  },[axios,getToken])
}
const message=e=>e.response?.data?.message || (e.isAxiosError?'Connection lost. Please try again.':e.message)

export default function MovieNight({watch=false}){
  const {id}=useParams()
  const {user,isLoaded}=useUser()
  const {hash}=useLocation()
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[id])
  return <main className={watch?'night watch-lounge':'night'}>
    {!isLoaded ? <p role="status">Opening Movie Night…</p> : user && id ?
      <Room key={user.id+id} id={id} watch={watch}/> :
      <Start key={user?.id+hash+watch} user={user} watch={watch} invite={hash.slice(1)}/>}
  </main>
}

function Start({user,invite,watch}){
  const {openSignIn}=useClerk()
  const {shows}=useAppContext()
  const api=useNightApi()
  const navigate=useNavigate()
  const [join,setJoin]=useState(!!invite)
  const [name,setName]=useState(user?.firstName || '')
  const [title,setTitle]=useState('')
  const [code,setCode]=useState(invite)
  const [rooms,setRooms]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const films=(shows.length ? shows : dummyShowsData).slice(0,3)
  useEffect(()=>{
    if(!user) return
    let active=true
    api('nights').then(data=>{if(active) setRooms(data.rooms)})
      .catch(e=>{if(active) setError(message(e))})
    return ()=>{active=false}
  },[api,user])
  async function submit(e){
    e.preventDefault()
    if(busy) return
    setBusy(true)
    setError('')
    try{
      const data=await api(join?'nights/join':'nights',join ?
        {name,invite:code.trim().split('#').at(-1)} : {name,title,watch})
      navigate((data.watch?'/watch/':'/night/')+data.id,{replace:!!invite})
    }catch(e){setError(message(e))}
    finally{setBusy(false)}
  }
  return <>
    <section className="night-intro">
      <div>
        <Link className="watch-switch" to={watch?'/night':'/watch'}><Sparkles size={16}/>{watch?'Plan a cinema trip':'Watch together online'} <ArrowRight size={16}/></Link>
        <h1>{watch?'Watch rooms':'Movie night'}</h1>
        <p>{invite?'You’ve been invited to a private room.':watch?'Bring up to four friends. Share a screen, play a video and hang out on camera.':'Invite up to four friends. Vote on a film and time, then choose your seats together.'}</p>
        {!user ? <button className="ticket-link" onClick={()=>openSignIn({fallbackRedirectUrl:location.href})}>
          <LockKeyhole size={17}/>Sign in to {invite?'join':'plan'}</button> :
          <form onSubmit={submit}>
            <div className="night-tabs">
              <button type="button" aria-pressed={!join} onClick={()=>setJoin(false)}>Create a room</button>
              <button type="button" aria-pressed={join} onClick={()=>setJoin(true)}>Join a room</button>
            </div>
            <label>Your display name<input required maxLength={32} value={name} onChange={e=>setName(e.target.value)}/></label>
            {join ? <label>Invitation link or code<input required value={code} onChange={e=>setCode(e.target.value)}/></label> :
              <label>Room name<input required maxLength={64} placeholder="Friday night crew" value={title} onChange={e=>setTitle(e.target.value)}/></label>}
            <button className="ticket-link" disabled={busy}>{busy?'Opening…':join?'Join room':'Create private room'} <ArrowRight size={17}/></button>
          </form>}
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="night-fan" aria-hidden="true">{films.map((m,i)=>
        <img alt="" key={m._id} src={artwork(m.poster_path,'w342')} onError={fallbackImage}
          style={{'--slot':i-(films.length-1)/2}}/>)}</div>
    </section>
    {!!rooms?.length && <section><h2>Your rooms</h2>
      {rooms.map(r=><Link className="night-entry" key={r.id} to={(r.watch?'/watch/':'/night/')+r.id}>
        {r.host && <Crown size={18}/>}<strong>{r.title}</strong><Users size={17}/>{r.count}/5
        <span>{r.watch?'Watch room':r.locked?'Screening chosen':'Voting'}</span><ArrowRight size={17}/>
      </Link>)}</section>}
  </>
}

function Room({id,watch}){
  const [party,setParty]=useState(null)
  const api=useNightApi()
  const navigate=useNavigate()
  const [data,setData]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [offline,setOffline]=useState(false)
  const [expired,setExpired]=useState(null)
  const version=useRef(0)
  const pending=useRef(false)
  const path='nights/'+id
  const refresh=useCallback(async()=>{
    if(pending.current) return
    const ticket=++version.current
    try {
      const result=await api(path)
      if(ticket!==version.current) return
      setData(result)
      setOffline(false)
    } catch(e){
      if(ticket!==version.current) return
      if([401,404].includes(e.response?.status)) setData(null)
      setOffline(true)
    }
  },[api,path])
  useEffect(()=>{
    let active=true,timer
    async function poll(){
      if(!document.hidden) await refresh()
      if(active) timer=setTimeout(poll,3000)
    }
    poll()
    window.addEventListener('focus',refresh)
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener('focus',refresh)}
  },[refresh])
  async function act(action,value){
    if(pending.current) return
    pending.current=true
    version.current++
    setBusy(true)
    setError('')
    try{
      if(action==='checkout'){
        const result=await api('booking/create',{roomId:id,revision:data.revision,
          showId:data.screening.id,expectedTime:data.screening.time,expectedPrice:data.screening.price,selectedSeats:data.members.filter(m=>!data.split||m.me).map(m=>m.seat),split:!!data.split,...value})
        window.location.assign(result.url)
        return
      }
      const updated=await api(path,{action,value,screening:data.screening?.id})
      if(action==='leave'||action==='end') navigate(data.watch?'/watch':'/night',{replace:true})
      else setData(updated)
      setOffline(false)
    } catch(e){
      setError(message(e))
      pending.current=false
      await refresh()
    } finally {
      pending.current=false
      setBusy(false)
    }
  }
  if(!data) return <><Link to={watch?'/watch':'/night'}>← Your rooms</Link><p role="status">{offline?
    'Room unavailable. Check your connection or ask the host for a new invitation.':'Opening room…'}</p></>
  const step=data.payment||(data.split&&data.members.every(m=>m.status==='Paid'))?2:data.locked?1:0
  return <>
    <Link to={data.watch?'/watch':'/night'}>← Your rooms</Link>
    <header className="night-head"><h1>{data.title}</h1>
      {!data.watch && <ol>{['Vote','Seats','Tickets'].map((s,i)=>
        <li key={s} aria-current={step===i?'step':undefined}>{i<step?<Check size={16}/>:i+1} {s}</li>)}</ol>}
      {data.host && <button className="end-room" disabled={busy} onClick={()=>{
        if(window.confirm('End this room for everyone and delete its chat? Purchased tickets will stay in My Bookings.')) act('end')
      }}>End room</button>}
    </header>
    <Members data={data} act={act} busy={busy}/>
    {data.host&&!data.locked&&<Link to="/friends">Invite from Friends →</Link>}
    {offline && <p role="alert">Updates paused. Reconnecting…</p>}
    {error && <p role="alert">{error}</p>}
    <div className="night-live">
      <div className="night-content">
        {data.watch?<WatchStage api={api} path={path} data={data} refresh={refresh} party={party} onGame={setParty} act={act}/>:<>
        <WatchParty api={api} path={path} party={party} host={data.host}/>
        <NightClock key={data.voteEnds || data.screening?.id || 'open'} data={data}
          act={act} busy={busy||offline} onEnd={setExpired}/>
        <div key={step} className="night-step">
          {data.locked ? <NightSeats data={data} act={act} busy={busy||offline}/> :
            <Ballot data={data} act={act} busy={busy||offline}
              closed={!!data.voteEnds && (expired===data.voteEnds || Date.parse(data.voteEnds)<=data.serverTime)}/>}
        </div>
        </>}
      </div>
      <NightChat api={api} path={path} data={data} refresh={refresh} onParty={setParty}/>
    </div>
  </>
}

function Members({data,act,busy}){
  const [copied,setCopied]=useState(false)
  const [manual,setManual]=useState(false)
  const link=location.origin+(data.watch?'/watch#':'/night#')+data.invite
  async function copy(){
    try{
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    }catch{setManual(true)}
  }
  return <section className="night-members">
    <div className="night-line">
      <strong><Users size={17}/> {data.members.length} / 5</strong>
      {data.members.map(m=><span key={m.key}>
        {m.host && <Crown size={15}/>}{m.name}{m.me?' (you)':''}
        {m.seat ? <b>{m.seat}</b>:m.show && !data.locked ? <Check size={15}/>:null}
        {data.host && !m.host && !data.payment && !data.split && <button disabled={busy} aria-label={'Remove '+m.name}
          onClick={()=>{
            if(window.confirm('Remove '+m.name+' and invalidate the old invitation?')){
              setCopied(false)
              act('remove',m.key)
            }
          }}><X size={16}/></button>}
      </span>)}
    </div>
    {data.invite && data.members.length<5 && <div className="night-line">
      <button onClick={copy}><Copy size={16}/>{copied?'Copied':'Copy invite link'}</button>
      <button disabled={busy} onClick={()=>{
        if(window.confirm('Replace the invitation? The old link will stop working.')){
          setCopied(false);act('rotate')
        }
      }}>Replace link</button>
      {manual && <input aria-label="Invitation" value={link} readOnly onFocus={e=>e.target.select()}/>}
    </div>}
    {!data.host && !data.payment && !data.split && <button disabled={busy} onClick={()=>{
      if(window.confirm('Leave this movie night? Your votes and seat will be removed.')) act('leave')
    }}>Leave room</button>}
  </section>
}

function Ballot({data,act,busy,closed}){
  const {shows,screenings,fetchShows,catalogState}=useAppContext()
  const me=data.members.find(m=>m.me)
  const available=screenings.filter(s=>Date.parse(s.time)>Date.now() && s.remaining>=data.members.length)
  const options=shows.filter(m=>available.some(s=>s.movieId===m._id))
  const tally=(field,value)=>data.members.filter(m=>m[field]===value).length
  const ranked=available.filter(s=>tally('show',s.showId))
    .sort((a,b)=>tally('show',b.showId)-tally('show',a.showId))
  const format=t=>new Date(t).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  const results=<Rankings {...{data,act,busy,closed,ranked,shows,tally,format}}/>
  return <>
    {closed && results}
    {!closed&&<SmartPlan {...{available,shows,data,act,busy,format}}/>}
    <div className="night-line"><h2>{closed?'Film results':'Pick a film'}</h2><button disabled={catalogState==='loading'} onClick={fetchShows}>Refresh showtimes</button></div>
    {!closed && <p>One vote each for a film and a screening. Change your votes until the host closes voting.</p>}
    {!options.length && <p role="status">{catalogState==='loading'?'Loading films…':'No screenings available for this group. Try refreshing.'}</p>}
    <div className="night-films">{options.map(m=>{
      const votes=tally('movie',m._id)
      return <button key={m._id} aria-pressed={me.movie===m._id} disabled={busy||closed}
        onClick={()=>act('movie',me.movie===m._id ? null:m._id)}>
        <img alt="" src={artwork(m.poster_path,'w342')} onError={fallbackImage}/>
        <strong>{m.title}</strong>
        <span key={votes}>{votes} {votes===1?'vote':'votes'}</span>
        <i style={{width:votes/data.members.length*100+'%'}}/>
      </button>
    })}</div>
    {!closed && me.movie && <section key={me.movie} className="night-step">
      <h2>Choose a showtime</h2>
      <div className="night-times">{available.filter(s=>s.movieId===me.movie).map(s=>
        <button key={s.showId} aria-pressed={me.show===s.showId} disabled={busy}
          onClick={()=>act('time',me.show===s.showId?null:s.showId)}>
          {format(s.time)} · {import.meta.env.VITE_CURRENCY}{s.price}
          <span>{tally('show',s.showId)} / {data.members.length}</span>
        </button>)}</div>
    </section>}
    {!closed && results}
  </>
}

function Rankings({data,act,busy,closed,ranked,shows,tally,format}){
  const board=useRef(null)
  const positions=useRef(new Map())
  const top=ranked.length ? tally('show',ranked[0].showId) : 0
  const tied=ranked.filter(s=>tally('show',s.showId)===top).length>1
  useLayoutEffect(()=>{
    const next=new Map()
    for(const row of board.current.children){
      const old=positions.current.get(row.dataset.id)
      next.set(row.dataset.id,row.offsetTop)
      if(old!==undefined && old!==row.offsetTop && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        row.animate([{transform:'translateY('+(old-row.offsetTop)+'px)'},{transform:'none'}],
          {duration:430,easing:'cubic-bezier(.2,.75,.3,1)'})
      }
    }
    positions.current=next
  })
  return <section className={'ranking'+(closed?' final-ranking':'')}>
    <h2>{closed?'Final showtime votes':'Group picks'}</h2>
    <p aria-live="polite">{!ranked.length ? closed?'No showtime votes. The host can resume voting.':'Showtime votes will appear here.' :
      (tied?'Tied for first. ':'')+(closed?'The host chooses the screening.':
      data.members.filter(m=>m.show).length+' of '+data.members.length+' voted on a time.')}</p>
    <div ref={board} className="rank-list">
      {ranked.map(s=>{
        const votes=tally('show',s.showId)
        return <div key={s.showId} data-id={s.showId} className={'rank-row'+(top===votes?' lead':'')}>
          <div>
            <strong>{top===votes && <Sparkles size={16}/>}{shows.find(m=>m._id===s.movieId)?.title}</strong>
            <small>{format(s.time)}</small>
          </div>
          <b key={votes}>{votes} / {data.members.length}</b>
          {data.host && <button className="ticket-link" disabled={busy} onClick={()=>act('lock',s.showId)}>Choose screening</button>}
          <i style={{width:votes/data.members.length*100+'%'}}/>
        </div>
      })}
    </div>
  </section>
}
