import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Star, X } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import { comparison, selectedMovies } from '../lib/planner'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'
import PosterLink from '../components/PosterLink'

export default function Compare(){
  const {shows,screenings,catalogState}=useAppContext()
  const [params,setParams]=useSearchParams()
  const live=shows.length>0
  const movies=live ? shows : dummyShowsData
  const chosen=params.has('film') ? selectedMovies(movies,params) : movies.slice(0,2)
  const others=movies.filter(m=>!chosen.includes(m))
  function update(list){
    setParams(list.length ? comparison(list) : {film:''},{replace:true})
  }
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[])
  return <main className="planner">
    <header><h1>Compare films</h1><Link to={'/movies?'+comparison(chosen)}><ArrowLeft size={16}/>Movies</Link></header>
    {catalogState==='loading' ? <p role="status">Loading films…</p>:<>
      {!live && <p>Sample films · Booking unavailable</p>}
      <div className="finder">
        {chosen.length<3 && !!others.length && <select value="" aria-label="Add a movie" onChange={e=>update([...chosen,others[Number(e.target.value)]])}>
          <option value="" disabled>Add a movie</option>
          {others.map((m,i)=><option key={m._id} value={i}>{m.title}</option>)}
        </select>}
        <span>{chosen.length} of 3 films</span>
        {chosen.length===3 && <span className="sm:hidden text-sm">Swipe to see all films</span>}
      </div>
      <div className="comparison" tabIndex={0} aria-label="Film comparison">
        {chosen.map(m=>{
          const upcoming=screenings.filter(s=>s.movieId===m._id && s.remaining>0 && Date.parse(s.time)>Date.now())
          return <article key={m._id}>
            <PosterLink movie={m} preview={!live}><img src={artwork(m.poster_path,'w342')} alt={m.title} onError={fallbackImage}/></PosterLink>
            <button aria-label={'Remove '+m.title} onClick={()=>update(chosen.filter(f=>f!==m))}><X size={17}/></button>
            <h2>{m.title}</h2>
            <span><Star size={15} fill="currentColor"/>{m.vote_average.toFixed(1)} · {m.release_date.slice(0,4)}</span>
            <p><small>Runtime</small>{timeFormat(m.runtime)}</p>
            <p><small>Genres</small>{m.genres.map(g=>g.name).join(', ')}</p>
            <p><small>Original language</small>{m.original_language ? new Intl.DisplayNames(['en'],{type:'language'}).of(m.original_language) : '—'}</p>
            {live && <p><small>Tickets from</small>{upcoming.length ? import.meta.env.VITE_CURRENCY+Math.min(...upcoming.map(s=>s.price)).toFixed(2) : 'Unavailable'}</p>}
            <Link className="ticket-link" to={live ? '/showtimes?movie='+m._id : '/preview/'+m._id}>{live?'Showtimes':'Preview'}</Link>
          </article>
        })}
      </div>
    </>}
  </main>
}
