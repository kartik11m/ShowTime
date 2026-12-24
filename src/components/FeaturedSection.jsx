import { ArrowRight, Shuffle } from 'lucide-react'
import { Link } from 'react-router-dom'
import MovieCard from './MovieCard'

export default function FeaturedSection({ movies, live }) {
  return <section id="showing" className="shelf">
    <header><h2>{live ? 'Now showing' : 'Explore films'}</h2>
      {movies.length>1 && <a className="discovery-jump" href="#discover"><Shuffle size={16}/>Help me choose</a>}
      {live && <Link to="/movies" onClick={() => window.scrollTo({top:0,behavior:'instant'})}>All movies <ArrowRight size={18}/></Link>}
    </header>
    <div className="posters">
      {movies.slice(0, 5).map((movie) => <MovieCard key={movie._id} movie={movie}
        preview={!live}/>)}
    </div>
  </section>
}
