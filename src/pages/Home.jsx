import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import HeroSection from '../components/HeroSection'
import FilmReel from '../components/FilmReel'
import FeaturedSection from '../components/FeaturedSection'
import Recommendations from '../components/Recommendations'
import TrailerSection from '../components/TrailerSection'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import './cinema.css'

export default function Home() {
  const { shows, catalogState, fetchShows } = useAppContext()
  const [trailer,setTrailer]=useState(null)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (catalogState === 'loading') window.scrollTo(0, 0)
  }, [hash, catalogState])
  const live = shows.length > 0
  const movies = live ? shows : dummyShowsData
  return <main className="cinema">
    {catalogState === 'loading' ? <div className="stage loading" role="status">Loading movies…</div> :
      <>
        <HeroSection movies={movies.slice(0, live ? 5 : movies.length)} live={live}
          key={String(live)} initial={0} onTrailer={setTrailer} watching={!!trailer}/>
        {!live && <p className="notice">
          {catalogState === 'error' ? 'Showtimes are unavailable.' : 'No screenings scheduled.'} Showing sample movies.{' '}
          <button onClick={fetchShows}>Check again</button>
        </p>}
        <FeaturedSection movies={movies} live={live}/>
        {movies.length>1 && <FilmReel movies={movies} live={live}/>}
        {live && <Recommendations/>}
      </>}
    <TrailerSection movies={catalogState==='loading'?[]:movies} live={live}
      selected={trailer} onSelect={setTrailer}/>
  </main>
}
