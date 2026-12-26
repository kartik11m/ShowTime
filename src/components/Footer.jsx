import { Link } from 'react-router-dom'

export default function Footer() {
  return <footer className="credits">
    <Link to="/" onClick={() => window.scrollTo(0,0)}>ShowTime</Link>
    <Link to="/movies" onClick={() => window.scrollTo(0,0)}>Browse movies</Link>
    <Link to="/showtimes">Showtimes</Link>
    <Link to="/compare">Compare films</Link>
    <Link to="/night">Movie night</Link>
    <Link to="/watch">Watch rooms</Link>
    <Link to="/#trailers" onClick={()=>document.getElementById('trailers')?.scrollIntoView()}>Trailers</Link>
    <span>© {new Date().getFullYear()} ShowTime</span>
  </footer>
}
