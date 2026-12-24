import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Clapperboard, Move, Star, X } from 'lucide-react'
import { arcadeGames, stops } from '../lib/stops'
import LobbyStops, { Locations, WalkPad } from '../components/LobbyStops'
import './wing.css'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'
import './explore.css'

export default function Explore() {
  const {shows,catalogState}=useAppContext()
  const [params,setParams]=useSearchParams()
  const navigate=useNavigate()
  const [leaving,setLeaving]=useState(false)
  const {state}=useLocation()
  const [tray,setTray]=useState(state?.tray || null)
  const [pick,setFilm]=useState(params.get('pick') || params.get('film'))
  const [show,setShow]=useState(params.get('show'))
  const zone=[...stops.slice(1).map(stop=>stop[0]),...arcadeGames].includes(params.get('room')) ? params.get('room') : null
  const live=shows.length>0
  const movies=live ? shows : dummyShowsData
  const requested=movies.findIndex(m=>String(m._id)===params.get('film'))
  const selected=requested<0 ? null : requested
  const page=Math.floor((selected ?? 0)/5)
  const first=page*5
  const films=movies.slice(first,first+5)
  const movie=movies[selected]
  const film=movie?._id || movies.find(m=>m._id===pick)?._id || movies[0]?._id
  const [ready,setReady]=useState(false)
  const [flat,setFlat]=useState(false)
  const [hover,setHover]=useState(null)
  const [error,setError]=useState(false)
  const canvas=useRef(null)
  const hall=useRef(null)
  const intro=useRef(!params.has('film') && !zone)
  const selection=useRef(null)
  const loading=catalogState==='loading'

  function visit(name){
    if(leaving) return
    if(name==='films'){
      hall.current?.select(null)
      name=null
    }
    if(movie) setFilm(movie._id)
    setParams(name ? {room:name} : {},{replace:true})
    setHover(null)
  }
  function enter(item){
    if(leaving) return
    const path=live ? '/movies/'+film+'/'+item.date : '/preview/'+film+'/auditorium'
    const done=()=>navigate(path,{state:{lobby:true,showId:item?.showId,tray}})
    setLeaving(true)
    if(flat || !hall.current) done()
    else hall.current.enter(done)
  }
  function choose(index){
    if(index!==null) setFilm(movies[index]._id)
    setParams(index===null ? {} : {film:movies[index]._id},{replace:true})
  }
  function next(direction){
    const current=selected ?? (direction===1 ? -1 : 0)
    choose((current+direction+movies.length)%movies.length)
  }

  useEffect(()=>{
    selection.current={selected,choose,zone,visit}
  })

  useEffect(()=>{
    if(loading || flat) return
    let disposed=false
    const failed=()=>{
      if(disposed) return
      setLeaving(false)
      setError(true)
      setFlat(true)
      setReady(true)
    }
    import('../lib/lobby').then(({createLobby})=>{
      if(disposed) return
      hall.current=createLobby(canvas.current,movies.slice(first,first+5),{
        intro:intro.current,
        onHover:setHover,
        onReady:()=>{intro.current=false;setReady(true)},
        onFailure:failed,
        onSelect:i=>typeof i==='string' ? selection.current.visit(i) : selection.current.choose(i===null ? null : first+i)
      })
      const index=selection.current.selected
      hall.current.select(selection.current.zone ?? (index!==null && index>=first && index<first+5 ? index-first : null))
    }).catch(failed)
    return ()=>{
      disposed=true
      hall.current?.dispose()
      hall.current=null
    }
  },[movies,first,loading,flat]) // The controller stays mounted while moving between posters.

  useEffect(()=>{
    hall.current?.select(zone ?? (selected===null ? null : selected-first))
  },[first,selected,zone])

  useEffect(()=>{
    function handleKey(e){
      if(loading || leaving || e.ctrlKey || e.metaKey || e.altKey) return
      if(zone){
        if(e.key==='Escape') visit(null)
        return
      }
      if(e.key==='Escape') {
        if(!ready && selected===null) hall.current?.skip()
        else if(selected===null) hall.current?.select(null)
        else choose(null)
      }
      if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
        e.preventDefault()
        next(e.key==='ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown',handleKey)
    return ()=>window.removeEventListener('keydown',handleKey)
  })

  return <main className={'lobby'+(leaving?' through-door':'')+(zone?' at-stop':'')}>
    {!flat && <canvas ref={canvas} aria-label="3D cinema lobby. Use arrow keys to browse movies."/>}
    <header inert={leaving}>
      <Link to="/" className="brand"><Clapperboard/>Show<span>Time</span></Link>
      <div className="lobby-modes">
        {!loading && !error && <button onClick={()=>{
          if(!flat) visit(null)
          setFlat(!flat)
          setReady(true)
          intro.current=false
          setHover(null)
        }}>{flat ? '3D lobby' : 'Poster list'}</button>}
        <Link to="/"><ArrowLeft size={16}/>Classic mode</Link>
      </div>
    </header>
    {loading ? <p className="lobby-loading">Loading films…</p> : <>
      {ready && !leaving && !movie && <Locations zone={zone} visit={visit}/>}
      {ready && !leaving && !zone && !movie && !flat && <WalkPad hall={hall}/>}
      {zone && !leaving && <LobbyStops {...{zone,visit,film,setFilm,show,setShow,tray,setTray,enter,live,movies}}/>}
      {flat && !zone && <div className="flat-wall">
        <h1>Explore films</h1>
        {error && <p>3D is unavailable. Select a poster to see the film.</p>}
        <div>{movies.map((m,i)=><button key={m._id} onClick={()=>choose(i)}>
          <img alt="" src={artwork(m.poster_path,'w342')} onError={fallbackImage}/>{m.title}
        </button>)}</div>
      </div>}
      {!ready && !movie && <button className="skip-door" onClick={()=>hall.current?.skip()}>Skip entrance <ArrowRight size={16}/></button>}
      {movie && <section className="lobby-info" key={movie._id} aria-live="polite">
        <button aria-label="Close film" onClick={()=>choose(null)}><X size={21}/></button>
        <div className="facts"><strong><Star size={15} fill="currentColor"/>{movie.vote_average.toFixed(1)}</strong>
          <span>{movie.release_date.slice(0,4)}</span><span>{timeFormat(movie.runtime)}</span></div>
        <h1>{movie.title}</h1>
        <small>{movie.genres.slice(0,3).map(g=>g.name).join(' / ')}</small>
        <p>{movie.overview}</p>
        <button className="lobby-admit" onClick={()=>visit('screen')}>Auditorium</button>
        <Link to={(live ? '/movies/' : '/preview/')+movie._id} state={{movie,fromLobby:true}}>
          {live ? 'Film & showtimes' : 'Preview film'} <ArrowRight size={17}/>
        </Link>
      </section>}
      {ready && !zone && !leaving && (!flat || movie) && <div className="lobby-console">
        {!movie && <div className="lobby-hint">
          {typeof hover==='string' ? (stops.find(s=>s[0]===hover)?.[1] || hover) :
           films[hover] ? films[hover].title : <><Move size={15}/> Drag to look · Tap to explore<span> · WASD to walk · Q/E to turn</span></>}
        </div>}
        <div className="lobby-strip">
          {movies.length>1 && <button aria-label="Previous movie" onClick={()=>next(-1)}><ChevronLeft/></button>}
          {films.map((m,i)=><button key={m._id} className="lobby-thumb" aria-label={m.title}
            aria-pressed={first+i===selected} onClick={()=>choose(first+i)} title={m.title}>
            <img src={artwork(m.poster_path,'w342')} alt="" onError={fallbackImage}/>
          </button>)}
          {movies.length>1 && <button aria-label="Next movie" onClick={()=>next(1)}><ChevronRight/></button>}
        </div>
        <div className="lobby-caption">{live ? 'Now showing' : 'Sample films'} · {movie ? selected+1 : first+1+'–'+(first+films.length)} of {movies.length}</div>
      </div>}
    </>}
  </main>
}
