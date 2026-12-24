import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Clapperboard, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { artwork, fallbackImage } from '../lib/artwork'
import './watchParty.css'

const Player=lazy(()=>import('youtube-video-element/react'))
const idle={position:0,playing:false,at:null}
const reactions=['🔥','❤️','😂','😮','🍿']
const positionAt=(state,now)=>state.position+(state.playing?Math.max(0,now-state.at)/1000:0)

function Screen({state,offset,stop}){
  const player=useRef(null)
  const [muted,setMuted]=useState(true)
  const [loading,setStatus]=useState('Loading trailer…')
  const [ended,setEnded]=useState()
  const status=ended===state.at?'Trailer finished':loading
  const [attempt,retry]=useState(0)
  const attach=useCallback(video=>{
    player.current=video
    // Cached metadata can arrive before Suspense reveals the player.
    if(video?.readyState>=1) setStatus('')
  },[])
  const {videoKey,playing}=state
  useEffect(()=>{
    const timeout=setTimeout(()=>setStatus(s=>s==='Loading trailer…'?'Trailer unavailable':s),12000)
    return ()=>clearTimeout(timeout)
  },[attempt])
  useEffect(()=>{
    if(status) return
    function align(){
      const video=player.current
      if(!video) return
      const target=positionAt(state,Date.now()+offset)
      if(video.duration && target>=video.duration){
        video.pause()
        setEnded(state.at)
        return
      }
      if(Math.abs(video.currentTime-target)>(playing?1.2:0.4)) video.currentTime=target
      if(playing && video.paused) video.play()?.catch(()=>setStatus('Tap to sync'))
      if(!playing && !video.paused) video.pause()
    }
    align()
    const timer=setInterval(align,1500)
    return ()=>clearInterval(timer)
  },[state,offset,status,playing])
  return <>
    <div className="wp-video">
      <Suspense fallback={null}>
        <Player ref={attach} key={attempt} src={'https://www.youtube.com/watch?v='+videoKey}
          style={{display:'block',width:'100%',height:'100%'}} defaultMuted muted={muted} playsInline controls={false}
          onLoadedMetadata={()=>setStatus('')} onError={()=>setStatus('Trailer unavailable')}
          onEnded={()=>{setEnded(state.at);stop?.()}}/>
      </Suspense>
      {status && <div className="wp-status">{status}
        {status==='Trailer unavailable' && <button onClick={()=>{retry(n=>n+1);setStatus('Loading trailer…')}}>Retry</button>}
        {status==='Tap to sync' && <button onClick={()=>{player.current.play().then(()=>setStatus('')).catch(()=>{})}}>Sync</button>}
      </div>}
    </div>
    <button className="wp-audio" aria-label={muted?'Unmute':'Mute'} onClick={()=>setMuted(!muted)}>
      {muted?<VolumeX size={17}/>:<Volume2 size={17}/>}
    </button>
  </>
}

export default function WatchParty({api,path,party,host}){
  const [joined,join]=useState(false)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const {shows,catalogState,fetchShows}=useAppContext()
  const state=party?.playback?.videoKey?party.playback:idle
  const {movieId,playing,at,title}=state
  const pops=party?.pops || 0
  const fill=pops?(pops-1)%20+1:0
  async function send(body){
    setError('')
    if(!body.emoji) setBusy(true)
    try {await api(path+'/party',body)}
    catch(e){setError(e.response?.data?.message || 'Could not reach the room. Try again.')}
    finally {if(!body.emoji) setBusy(false)}
  }
  const control=(playing,position=0,id=movieId)=>send({movieId:id,playing,position,previous:party.playback?.at ?? null})
  return <section className="wp" aria-label="Watch party">
    <div className="wp-head">
      <Clapperboard size={22}/>
      <div><strong>Watch party</strong>
        <small>{title?(playing?'Now playing · ':'Paused · ')+title:host?'You control the trailers':'The host controls playback'}</small>
      </div>
      <button disabled={!party} aria-expanded={joined} aria-label={joined?'Leave player':'Join watch party'}
        onClick={()=>join(!joined)}>{joined?<X size={17}/>:playing?'Join live':'Watch together'}</button>
    </div>
    {joined && <div className="wp-body">
      {movieId && <div className="wp-stage">
        <Screen key={movieId} state={state} offset={party.offset} stop={host?()=>control(false):null}/>
        <div className="wp-float" aria-hidden="true">
          {party.events?.filter(event=>event.at>=at && event.at>=party.latest-3000).map(event=>
            <span key={event._id} style={{left:10+event.at%68+'%'}}>{event.emoji}<small>{event.name}</small></span>)}
        </div>
      </div>}
      {movieId && <div className="wp-row">
        {host?<><button disabled={busy} onClick={()=>control(!playing,Math.min(900,positionAt(state,Date.now()+party.offset)))}>
          {playing?'Pause':'Play'}</button>
          <button disabled={busy} aria-label="Restart trailer" onClick={()=>control(true)}><RotateCcw size={16}/></button>
        </>:<small>Synced with host</small>}
      </div>}
      {host ? <div className="wp-picker">
        <small role="status">{busy?'Updating playback…':'Now showing · Select a trailer for everyone'}</small>
        <div>{shows.map(movie=><button key={movie._id} disabled={busy}
          aria-label={'Play trailer for '+movie.title} aria-pressed={movie._id===movieId}
          onClick={()=>control(true,0,movie._id)}>
          <img loading="lazy" src={artwork(movie.poster_path,'w342')} alt="" onError={fallbackImage}/>
          <span>{movie.title}</span>
        </button>)}</div>
        {!shows.length && (catalogState==='loading'?<small>Loading films…</small>:
          <button onClick={fetchShows}>No films available · Refresh</button>)}
      </div>:!movieId && <div className="wp-row">Waiting for the host to choose a trailer…</div>}
      {error && <p role="alert">{error}</p>}
      {movieId &&
      <div className="wp-row wp-react">
        {reactions.map(emoji=><button key={emoji} aria-label={emoji==='🍿'?'Add popcorn':'React '+emoji}
          onClick={()=>send({emoji})}>{emoji}</button>)}
        <div className="wp-meter" aria-live="polite"><small>{fill===20?'Bowl full!':fill+' / 20 pops'}</small>
          <div><i style={{width:fill*5+'%'}}/></div></div>
      </div>}
    </div>}
  </section>
}
