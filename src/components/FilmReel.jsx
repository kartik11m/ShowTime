import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Shuffle, Star } from 'lucide-react'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'
import PosterLink from './PosterLink'
import './filmReel.css'

const moods = [
  ['Anything', []],
  ['Make me laugh', ['Comedy','Family','Animation']],
  ['Give me chills', ['Horror','Mystery','Thriller']],
  ['Take me away', ['Adventure','Fantasy','Science Fiction']],
  ['Get my pulse racing', ['Action','Crime','War']],
  ['Make me feel', ['Drama','Romance','Music']]
]
const wrap = (i,n) => ((i%n)+n)%n
const slots = [-3,-2,-1,0,1,2,3]

export default function FilmReel({movies,live}) {
  const [choice,setChoice] = useState('Anything')
  const options = moods.map(([label,genres])=>({
    label,
    films:genres.length ? movies.filter(m=>m.genres.some(g=>genres.includes(g.name))) : movies
  })).filter(group=>group.films.length)
  const active = options.find(o=>o.label===choice) || options[0]

  return <section id="discover" className="discovery" aria-labelledby="reel-heading">
    <h2 id="reel-heading">What are you in the mood for?</h2>
    <div className="mood-options" role="group" aria-label="Film mood">
      {options.map(({label})=><button key={label} aria-pressed={label===active.label}
        onClick={()=>setChoice(label)}>{label}</button>)}
    </div>
    <Wheel key={active.label} films={active.films} live={live}/>
  </section>
}

function Wheel({films,live}) {
  const [position,setPosition] = useState(0)
  const [picked,setPicked] = useState(0)
  const [moving,setMoving] = useState(false)
  const animation = useRef(0)
  const gesture = useRef(null)
  const count = films.length
  const center = Math.round(position)
  const movie = films[wrap(picked,count)]
  useEffect(()=>()=>cancelAnimationFrame(animation.current),[])

  function settle(to, duration=460) {
    cancelAnimationFrame(animation.current)
    const start=performance.now()
    const from=position
    function finish() {
      setPosition(to)
      setPicked(to)
      setMoving(false)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || from===to) return finish()
    setMoving(true)
    function step(now) {
      const t=Math.max(0,(now-start)/duration)
      if (t>=1) return finish()
      setPosition(from+(to-from)*(1-(1-t)**3))
      animation.current=requestAnimationFrame(step)
    }
    animation.current=requestAnimationFrame(step)
  }

  function surprise() {
    // Start with a different title, then travel far enough for a full spin.
    const offset=1+Math.floor(Math.random()*(count-1))
    const distance=offset+(count<8 ? Math.ceil(7/count)*count : 0)
    settle(center+distance,1750)
  }
  function down(e) {
    if (!e.isPrimary || e.button!==0 || count<2) return
    cancelAnimationFrame(animation.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    const card=e.target.closest('[data-slot]')
    gesture.current={x:e.clientX,from:position,slot:card ? Number(card.dataset.slot) : null,
      width:e.currentTarget.querySelector('img').offsetWidth,dragged:false}
  }
  function drag(e) {
    const g=gesture.current
    if(!g || !e.isPrimary) return
    const dx=g.x-e.clientX
    if(Math.abs(dx)>5) g.dragged=true
    if(g.dragged) {
      setMoving(true)
      setPosition(g.from+dx/g.width)
    }
  }
  function up(e) {
    const g=gesture.current
    if(!g || !e.isPrimary) return
    gesture.current=null
    if(e.type==='pointercancel') return settle(center)
    if(!g.dragged) return settle(g.slot ?? center)
    const distance=(g.x-e.clientX)/g.width
    settle(Math.round(g.from+distance+Math.sign(distance)*Math.min(.32,Math.abs(distance))))
  }
  return <div className="wheel" onKeyDown={e=>{
    if(count<2 || !['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    settle(center+(e.key==='ArrowLeft' ? -1 : 1))
  }}>
    <img className="reel-light" key={movie._id} alt="" loading="lazy"
      src={artwork(movie.backdrop_path,'w780')} onError={fallbackImage}/>
    <div className="film-track" aria-hidden="true" onPointerDown={down} onPointerMove={drag}
      onPointerUp={up} onPointerCancel={up}>
      {slots.map(offset=>{
        const slot=center+offset
        const d=slot-position
        const depth=Math.abs(d)
        if(depth>=Math.min(3,count/2+.5)) return null
        const m=films[wrap(slot,count)]
        return <div className="reel-frame" key={slot} data-slot={slot} data-current={offset===0 || undefined} style={{
          transform:'translate(-50%,-50%) translateX('+(d*92)+'%) rotateY('+(-Math.sign(d)*Math.min(depth*34,53))+'deg) scale('+ (1-.13*depth)+')',
          zIndex:Math.round(100-depth*25),
          opacity:Math.min(1,3-depth,count/2+.5-depth),
          filter:'brightness('+Math.max(.36,1-depth*.28)+')'
        }}>
          <img src={artwork(m.poster_path,'w500')} draggable="false" alt="" loading="lazy" onError={fallbackImage}/>
        </div>
      })}
    </div>
    {count>1 && <div className="wheel-controls">
      <button aria-label="Previous pick" onClick={()=>settle(center-1)}><ChevronLeft/></button>
      <button onClick={surprise} disabled={moving}><Shuffle size={18}/>Surprise me</button>
      <button aria-label="Next pick" onClick={()=>settle(center+1)}><ChevronRight/></button>
    </div>}
    <div className="pick-copy" aria-live="polite" aria-atomic="true">
      <div key={movie._id}>
        <p><Star size={14} fill="currentColor"/>{movie.vote_average.toFixed(1)} · {movie.genres.slice(0,2).map(g=>g.name).join(' / ')} · {timeFormat(movie.runtime)}</p>
        <h3>{movie.title}</h3>
      </div>
      <PosterLink className="pick-link" movie={movie} preview={!live} aria-disabled={moving}
        tabIndex={moving ? -1 : 0}>{live ? 'See showtimes' : 'Preview film'}<ArrowUpRight size={18}/></PosterLink>
    </div>
  </div>
}
