import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Play, Star, Ticket, Square, Volume2, VolumeX } from 'lucide-react'
import { useHeroTrailer } from '../lib/useHeroTrailer'
import toast from 'react-hot-toast'
import { dummyShowsData } from '../assets/assets'
import { useAppContext } from '../context/AppContext'
import { artwork, fallbackImage } from '../lib/artwork'
import timeFormat from '../lib/timeFormat'
import MovieCard from '../components/MovieCard'
import DateSelect from '../components/DateSelect'
import { TrailerDialog } from '../components/TrailerSection'
import './details.css'

export default function MovieDetails({preview = false}) {
  const {id} = useParams()
  return <Film key={String(preview)+id} id={id} preview={preview}/>
}

function FilmBackdrop({id,watching,children}){
  const [stopped,setStopped]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const {state}=useLocation()
  const {stage,mount,ready,muted,toggleSound}=useHeroTrailer(id,watching || stopped,state?.trailerStart)
  const sound=muted?'Unmute preview':'Mute preview'
  const playback=stopped?'Play background trailer':'Stop background trailer'
  return <>
    <div ref={stage} className="hero-preview" data-playing={ready} aria-hidden="true" inert>
      <div ref={mount}/>
    </div>
    <div className="premiere-toolbar">
      {children}
      {(ready || stopped) && <div className="transport" role="group" aria-label="Background trailer">
        <button aria-label={playback} title={playback} onClick={()=>setStopped(!stopped)}>
          {stopped?<Play size={16}/>:<Square size={13} fill="currentColor"/>}
        </button>
        {ready && <button className="hero-sound" aria-label={sound} title={sound} onClick={toggleSound}>
          {muted?<VolumeX size={18}/>:<Volume2 size={18}/>}
        </button>}
      </div>}
    </div>
  </>
}

function Film({id, preview}) {
  const {shows, axios, user, getToken, favoriteMovies, fetchFavoriteMovies} = useAppContext()
  const catalog = preview ? dummyShowsData : shows
  const {state} = useLocation()
  const [result,setResult] = useState(null)
  const [attempt,setAttempt] = useState(0)
  const [watch,setWatch]=useState(false)
  const [saving,setSaving] = useState(false)
  const movie = result?.movie || catalog.find(m => String(m._id) === id) ||
    (String(state?.movie?._id) === id && state?.movie)
  const saved = favoriteMovies.some(m => String(m._id) === id)

  useLayoutEffect(() => {
    window.scrollTo({top:0,behavior:'instant'})
  }, [])
  useEffect(() => {
    if (preview) return
    const controller = new AbortController()
    axios.get('/api/show/' + id, {signal:controller.signal, timeout:10000})
      .then(({data}) => {
        if (!controller.signal.aborted) setResult(data.success && data.movie ? data : {error:true})
      })
      .catch(() => {if (!controller.signal.aborted) setResult({error:true})})
    return () => controller.abort()
  }, [axios,id,preview,attempt])

  async function toggleFavorite() {
    if (!user) return toast.error('Sign in to save movies')
    setSaving(true)
    try {
      const {data} = await axios.post('/api/user/update-favorite', {movieId:id},
        {headers:{Authorization:'Bearer ' + await getToken()}})
      if (!data.success) throw new Error()
      await fetchFavoriteMovies()
      toast.success(data.message)
    } catch {
      toast.error('Could not update favorites. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const retry = <button className="underline" onClick={() => {
    setResult(null)
    setAttempt(n => n+1)
  }}>Try again</button>
  if (!movie) return <main className="film-status" role="status">
    {preview ? <Link to="/">Return to previews</Link> : result?.error ?
      <>Movie unavailable. {retry} <Link to="/movies">Browse movies</Link></> : 'Loading film…'}
  </main>

  const genres = movie.genres.map(g => g.name)
  const affinity = film => film.genres.filter(g => genres.includes(g.name)).length
  const related = catalog.filter(m => String(m._id) !== id)
    .sort((a,b) => affinity(b)-affinity(a)).slice(0,5)
  const casts = movie.casts?.filter(person => person.name).slice(0,16)
  return <main className="details">
    {watch && <TrailerDialog movie={movie} close={()=>setWatch(false)}/>}
    <section className="premiere">
      <img className="panorama" alt="" src={artwork(movie.backdrop_path)} onError={fallbackImage}/>
      <FilmBackdrop id={id} watching={watch}>
        <Link className="return-link" to={state?.fromLobby ? '/explore?film='+id : preview ? '/#showing' : '/movies'}
          onClick={() => window.scrollTo({top:0,behavior:'instant'})}><ArrowLeft size={17}/>{state?.fromLobby ? 'Back to lobby' : preview ? 'Previews' : 'All movies'}</Link>
      </FilmBackdrop>
      <img className="detail-poster" data-movie={id} alt={movie.title + ' poster'}
        src={artwork(movie.poster_path || movie.backdrop_path,'w500')} onError={fallbackImage}/>
      <div className="synopsis">
        <div className="facts">
          <strong><Star fill="currentColor" size={16}/>{movie.vote_average.toFixed(1)}</strong>
          <span>{movie.release_date.slice(0,4)}</span><span>{timeFormat(movie.runtime)}</span>
          {movie.original_language && <span>{new Intl.DisplayNames(['en'],{type:'language'}).of(movie.original_language)}</span>}
        </div>
        <h1>{movie.title}</h1>
        <div className="genres">{genres.join('   /   ')}</div>
        <p>{movie.overview}</p>
        <button className="detail-trailer" onClick={()=>setWatch(true)} aria-haspopup="dialog">
          <Play size={16} fill="currentColor"/>Watch trailer
        </button>
        {preview ? <div className="detail-actions"><Link className="ticket-link" to={'/preview/' + id + '/auditorium'}><Ticket size={19}/>Try 3D auditorium</Link><span>Demo only</span></div> :
          <div className="detail-actions">
            <Link className="text-sm underline" to={'/compare?film='+movie._id}>Compare</Link>
            <a className="ticket-link" href="#dateSelect"><Ticket size={19}/>Book tickets</a>
            <button aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={saved} disabled={saving} onClick={toggleFavorite}>
              <Heart fill={saved ? 'currentColor' : 'none'} size={21}/>
            </button>
          </div>}
      </div>
    </section>
    {!preview && <section className="shelf screenings" id="dateSelect">
      <header><h2>Choose a date</h2></header>
      {!result ? <p role="status">Loading showtimes…</p> : result.error ?
        <p>Showtimes unavailable. {retry}</p> : <DateSelect dateTime={result.dateTime || {}} id={id}/>}
    </section>}
    {!!casts?.length && <Cast casts={casts} preview={preview}/>}
    {!!related.length && <section className="shelf">
      <header><h2>More like this</h2></header>
      <div className="posters">{related.map(m =>
        <MovieCard movie={m} key={m._id} preview={preview}/>)}</div>
    </section>}
  </main>
}

function Cast({casts, preview}) {
  const row = useRef(null)
  function move(direction) {
    row.current.scrollBy({left:direction * row.current.clientWidth * .8})
  }
  return <section className="shelf cast">
    <header><h2>{preview ? 'Sample cast' : 'Cast'}</h2>
      <div><button aria-label="Previous cast" onClick={() => move(-1)}><ChevronLeft/></button>
        <button aria-label="Next cast" onClick={() => move(1)}><ChevronRight/></button></div>
    </header>
    <ul ref={row} className="no-scrollbar">{casts.map((person,i) =>
      <li key={person.id || i}>
        <div>{person.name[0]}{person.profile_path && <img alt="" loading="lazy"
          src={artwork(person.profile_path,'w185')} onError={e => e.currentTarget.hidden = true}/>}</div>
        {person.name}
        {person.character && <small>{person.character}</small>}
      </li>)}</ul>
  </section>
}
