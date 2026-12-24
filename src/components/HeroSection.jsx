import { useEffect, useState } from 'react'
import PosterLink from './PosterLink'
import { ChevronLeft, ChevronRight, Pause, Play, Star, Ticket, Clapperboard, Volume2, VolumeX } from 'lucide-react'
import { useHeroTrailer } from '../lib/useHeroTrailer'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'

const duration = 22000
const pad = n => String(n).padStart(2, '0')

export default function HeroSection({ movies, live, initial, watching, onTrailer }) {
  const [slide, setSlide] = useState({index:initial})
  const index=slide.index % movies.length
  const previous=movies[slide.previous]
  const [paused, setPaused] = useState(() => initial > 0 || matchMedia('(prefers-reduced-motion: reduce)').matches)
  const count = movies.length
  const movie = movies[index]
  const {stage,mount,visible,ready,muted,toggleSound}=useHeroTrailer(movie._id,paused || watching)
  const stopped=paused || watching || !visible
  const [leaving,setLeaving]=useState(false)
  useEffect(() => {
    if (stopped || count < 2) return
    const fade=setTimeout(()=>setLeaving(true),duration-850)
    const timer = setTimeout(() => setSlide({index:(index+1)%count,previous:index}), duration)
    return () => {clearTimeout(timer);clearTimeout(fade);setLeaving(false)}
  }, [index, count, stopped])

  function choose(i) {
    const next=(i+count)%count
    if(next!==index) setSlide({index:next,previous:index})
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(false)
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || paused) return
    const el = event.currentTarget
    el.style.setProperty('--pan', (event.clientX / el.clientWidth - .5) * 26 + 'px')
  }

  return <section ref={stage} className="stage" aria-label="Featured films" onPointerMove={move}
    data-paused={stopped} style={{'--duration': duration + 'ms'}}>
    <div className="scene">
      {previous && previous!==movie && <img key={previous._id} className="scene-out" src={artwork(previous.backdrop_path)} alt="" onError={fallbackImage}/>}
      <img key={movie._id} className={previous?'scene-in':''} src={artwork(movie.backdrop_path)}
        onLoad={e=>{e.currentTarget.dataset.ready='true'}} alt="" fetchPriority="high" onError={fallbackImage}/>
    </div>
    <div className="hero-preview" data-playing={ready && !leaving} aria-hidden="true" inert>
      <div ref={mount}/>
    </div>
    <div className="billing" key={movie._id} aria-live={paused ? 'polite' : 'off'}>
      <div className="feature-label"><span/>{live ? 'Now in cinemas' : 'Movie preview'}</div>
      <h1 className={movie.title.length > 24 ? 'long' : ''}><span>{movie.title}</span></h1>
      <div className="facts">
        <strong><Star size={16} fill="currentColor"/>{movie.vote_average.toFixed(1)}</strong>
        <span>{movie.release_date.slice(0,4)}</span>
        <span>{timeFormat(movie.runtime)}</span>
        <span>{movie.genres.slice(0,2).map(g => g.name).join(' / ')}</span>
      </div>
      <p>{movie.overview}</p>
      <div className="actions">
        {live && <PosterLink className="buy" movie={movie}><Ticket size={19}/>Book tickets</PosterLink>}
        <button className={live ? '' : 'buy'} onClick={()=>onTrailer(movie)}
          aria-label={'Watch trailer for '+movie.title}><Play size={16} fill="currentColor"/>Watch trailer</button>
        {!live && <PosterLink movie={movie} preview><Clapperboard size={18}/>Film details</PosterLink>}
      </div>
    </div>
    <div className="reel">
      <div className="transport">
        {count>1 && <button aria-label="Previous film" onClick={() => choose(index-1)}><ChevronLeft/></button>}
        <button aria-label={paused ? 'Play featured preview' : 'Pause featured preview'} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16}/> : <Pause size={16}/>}
        </button>
        {count>1 && <button aria-label="Next film" onClick={() => choose(index+1)}><ChevronRight/></button>}
        <button className="hero-sound" disabled={!ready} onClick={toggleSound}
          aria-label={muted?'Unmute preview':'Mute preview'} title={muted?'Unmute preview':'Mute preview'}>
          {muted?<VolumeX size={18}/>:<Volume2 size={18}/>}
        </button>
        {count>1 && <><b>{pad(index+1)}</b><div className="track"><i key={index + '-' + stopped}/></div>{pad(count)}</>}
      </div>
      {count>1 && <div className="frames">
        {movies.map((m,i) => <button key={m._id} aria-label={'Feature ' + m.title}
          aria-pressed={i === index} onClick={() => choose(i)}>
          <img src={artwork(m.poster_path,'w342')} alt="" onError={fallbackImage}/>
        </button>)}
      </div>}
    </div>
  </section>
}
