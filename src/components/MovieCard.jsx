import { Star, Ticket, Eye } from 'lucide-react'
import PosterLink from './PosterLink'
import timeFormat from '../lib/timeFormat'
import { artwork, fallbackImage } from '../lib/artwork'
import { revealFrame } from '../lib/motion'

function tilt(event) {
  if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = event.currentTarget
  const box = el.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width
  const y = (event.clientY - box.top) / box.height
  el.style.setProperty('--tilt', 'rotateY(' + (x-.5)*14 + 'deg) rotateX(' + (.5-y)*10 + 'deg)')
  el.style.setProperty('--shine', x*100 + '% ' + y*100 + '%')
}

export default function MovieCard({ movie, preview }) {
  const poster = artwork(movie.poster_path || movie.backdrop_path, 'w500')
  return <PosterLink className="film" movie={movie} preview={preview} onPointerMove={tilt}
    onPointerLeave={e => e.currentTarget.style.removeProperty('--tilt')}>
    <span ref={revealFrame} className="print" style={{'--poster':'url("' + poster + '")'}}>
      <img src={poster} alt="" loading="lazy" onError={fallbackImage}/>
      <span className="score"><Star size={13} fill="currentColor"/>{movie.vote_average.toFixed(1)}</span>
      <span className="card-action">{preview ? <><Eye size={16}/>Preview</> : <><Ticket size={16}/>Book tickets</>}</span>
    </span>
    <strong>{movie.title}</strong>
    <small>{movie.genres[0]?.name} · {timeFormat(movie.runtime)}</small>
  </PosterLink>
}
