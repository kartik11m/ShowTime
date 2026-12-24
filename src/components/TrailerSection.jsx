import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Square, Ticket, Volume2, VolumeX, X } from 'lucide-react'
import PosterLink from './PosterLink'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { useHeroTrailer } from '../lib/useHeroTrailer'
import { useAppContext } from '../context/AppContext'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'
import './trailerReel.css'

gsap.registerPlugin(useGSAP)
const number=n=>String(n).padStart(2,'0')

function TrailerPanels({movies,live,watching,onSelect}){
  const [focus,setFocus]=useState(null)
  const [hovered,setHovered]=useState(false)
  const [keyboard,setKeyboard]=useState(false)
  const [stopped,setStopped]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const index=Math.max(0,movies.findIndex(m=>m._id===focus))
  const film=movies[index]
  const page=Math.floor(index/5)*5
  const panels=movies.slice(page,page+5)
  const [source,setSource]=useState(film._id)
  const switching=source!==film._id
  const {stage,mount,ready,visible,muted,toggleSound,position}=useHeroTrailer(source,watching || stopped || switching)
  const nextId=movies[(index+1)%movies.length]._id
  const rotate=visible && !hovered && !keyboard && !stopped && !watching && !switching && movies.length>1
  const beam=useRef(null)
  const move=useRef(null)
  const ids=panels.map(m=>m._id).join(',')
  useEffect(()=>{
    if(!switching) return
    const timer=setTimeout(()=>setSource(film._id),260)
    return ()=>clearTimeout(timer)
  },[film._id,switching])

  useGSAP(()=>{
    if(!rotate) return
    const media=gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      // Start a fresh preview interval once playback begins. Skip unavailable videos.
      const duration=ready?15:10
      const timeline=gsap.timeline({onComplete:()=>setFocus(nextId)})
      if(ready){
        timeline.fromTo('.tr-progress',{scaleX:0},{scaleX:1,duration,ease:'none'})
        timeline.to('.tr-video',{opacity:0,duration:.75,ease:'power2.in'},duration-.75)
      } else {
        timeline.to({},{duration})
      }
    })
    return ()=>media.revert()
  },{scope:stage,dependencies:[rotate,ready,film._id,nextId],revertOnUpdate:true})

  useGSAP(()=>{
    const media=gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      const options={duration:.32,ease:'power3.out'}
      move.current={x:gsap.quickTo(beam.current,'x',options),y:gsap.quickTo(beam.current,'y',options)}
      return ()=>{move.current=null}
    })
    return ()=>media.revert()
  },{scope:stage})

  useGSAP(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes=stage.current.querySelectorAll('.tr-panel')
    const expand=nodes.length===1?1:Math.max(3,(nodes.length-1)*1.35)
    gsap.to(nodes,{flexGrow:i=>i===index-page?expand:1,duration:reduced?0:.7,ease:'power3.inOut',overwrite:true})
    if(!reduced){
      gsap.fromTo('.tr-caption > *',{yPercent:105,opacity:0},{yPercent:0,opacity:1,delay:.25,duration:.48,stagger:.06,ease:'power3.out',overwrite:true})
      gsap.fromTo('.tr-active .tr-art',{scale:1.1},{scale:1,duration:1.1,ease:'power2.out',overwrite:true})
    }
  },{scope:stage,dependencies:[index,ids]})

  function spotlight(e){
    if(!move.current || e.pointerType!=='mouse') return
    const rect=stage.current.getBoundingClientRect()
    move.current.x(e.clientX-rect.left)
    move.current.y(e.clientY-rect.top)
  }
  function step(delta){
    setFocus(movies[(index+delta+movies.length)%movies.length]._id)
  }
  const sound=muted?'Unmute featured trailer':'Mute featured trailer'
  const playback=stopped?'Play trailer preview':'Stop trailer preview'
  return <>
    <header><h2>Trailers</h2>
      <div className="tr-controls">
        <button aria-label={playback} title={playback} onClick={()=>setStopped(!stopped)}>
          {stopped?<Play size={15} fill="currentColor"/>:<Square size={12} fill="currentColor"/>}
        </button>
        <button aria-label={sound} title={sound} disabled={!ready} onClick={toggleSound}>
          {muted?<VolumeX size={18}/>:<Volume2 size={18}/>}
        </button>
        {movies.length>1 && <>
          <span><b>{number(index+1)}</b> / {number(movies.length)}</span>
          <button aria-label="Previous trailer" onClick={()=>step(-1)}><ChevronLeft size={19}/></button>
          <button aria-label="Next trailer" onClick={()=>step(1)}><ChevronRight size={19}/></button>
        </>}
      </div>
    </header>
    <div className="tr-bank">
      <div className="tr-light" aria-hidden="true">
        {panels.map(m=><img key={m._id} alt="" loading="lazy" src={artwork(m.backdrop_path || m.poster_path,'w780')} data-lit={m===film}/>)}
      </div>
      <div className="tr-reel" style={{'--panels':panels.length}} ref={stage} onPointerMove={spotlight}
        onPointerEnter={e=>{if(e.pointerType==='mouse') setHovered(true)}}
        onPointerLeave={()=>setHovered(false)} onPointerCancel={()=>setHovered(false)}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setKeyboard(false)}}>
        {panels.map((movie,i)=>{
          const active=movie===film
          return <div key={movie._id} className={'tr-panel'+(active?' tr-active':'')}
            onPointerMove={e=>{if(!active && e.pointerType==='mouse') setFocus(movie._id)}}>
            <div className="tr-media">
              <img className="tr-art" loading="lazy" src={artwork(movie.backdrop_path || movie.poster_path,'w1280')} alt="" onError={fallbackImage}/>
              {active && <div className="tr-video" aria-hidden="true" inert>
                <div className="hero-preview" data-playing={ready}><div ref={mount}/></div>
              </div>}
            </div>
            <button className="tr-open" aria-label={(active?'Watch trailer for ':'Feature ')+movie.title}
              aria-current={active?'true':undefined}
              onFocus={e=>{if(e.currentTarget.matches(':focus-visible')){setKeyboard(true);setFocus(movie._id)}}}
              onClick={()=>active?onSelect(movie):setFocus(movie._id)}>
              <span className="tr-number">{number(page+i+1)}</span>
              {!active && <strong className="tr-spine">{movie.title}</strong>}
            </button>
            {active && <div className="tr-caption">
                <small>{live?movie.genres[0]?.name:'Sample film'} · {timeFormat(movie.runtime)}</small>
                <strong>{movie.title}</strong>
                <div className="tr-actions">
                  <span className="tr-play" aria-hidden="true"><Play size={15} fill="currentColor"/>Watch trailer</span>
                  {live && <PosterLink movie={movie} trailerPosition={position} className="ticket-link"
                    onFocus={e=>{if(e.currentTarget.matches(':focus-visible')) setKeyboard(true)}}>
                    <Ticket size={17}/>Book tickets
                  </PosterLink>}
                </div>
            </div>}
            {active && <div className="tr-progress" aria-hidden="true"/>}
          </div>
        })}
        <div className="tr-beam" ref={beam} aria-hidden="true"/>
      </div>
    </div>
  </>
}

export default function TrailerSection({movies,live,selected,onSelect}) {
  return <section id="trailers" className="shelf">
    {movies.length?<TrailerPanels movies={movies} live={live} watching={!!selected} onSelect={onSelect}/>:<p role="status">Loading trailers…</p>}
    {selected && <TrailerDialog key={selected._id} movie={selected} close={()=>onSelect(null)}/>}
  </section>
}

export function TrailerDialog({movie,close}){
  const dialog=useRef(null)
  const {axios}=useAppContext()
  const [video,setVideo]=useState()
  const [retry,setRetry]=useState(0)
  useEffect(()=>{dialog.current.showModal()},[])
  useEffect(()=>{
    const controller=new AbortController()
    axios.get('/api/show/'+movie._id+'/trailer',{signal:controller.signal,timeout:10000})
      .then(({data})=>{if(!controller.signal.aborted) setVideo(data.key || null)})
      .catch(()=>{if(!controller.signal.aborted) setVideo(false)})
    return ()=>controller.abort()
  },[axios,movie._id,retry])
  const search=movie.title+' '+movie.release_date.slice(0,4)+' official trailer'
  return <dialog className="trailer-dialog" ref={dialog} aria-label={movie.title+' trailer'} onClose={close}
    onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
    <div className="trailer-title"><strong>{movie.title}</strong>
      <button aria-label="Close trailer" onClick={()=>dialog.current.close()}><X/></button>
    </div>
    {video ? <iframe title={movie.title+' trailer'} allow="autoplay; fullscreen" allowFullScreen
      src={'https://www.youtube-nocookie.com/embed/'+video+'?autoplay=1'}/> :
      <div className="trailer-message" role="status">
        {video===undefined?'Finding trailer…':video===null?'No trailer available for this film.':'Couldn’t load the trailer.'}
        {video===false && <button onClick={()=>{setVideo(undefined);setRetry(n=>n+1)}}>Try again</button>}
      </div>}
    {video!==undefined && <a className="trailer-source" target="_blank" rel="noopener noreferrer"
      href={video?'https://www.youtube.com/watch?v='+video:'https://www.youtube.com/results?search_query='+encodeURIComponent(search)}>
      {video?'Watch on YouTube':'Search YouTube for this trailer'} ↗</a>}
  </dialog>
}

