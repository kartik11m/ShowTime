import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, Check, Plus, Search } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import MovieCard from '../components/MovieCard'
import { comparison, selectedMovies } from '../lib/planner'
import './planner.css'
import { usePosterLayout } from '../lib/motion'

export default function Movies(){
  const {shows,catalogState,fetchShows}=useAppContext()
  const [params,setParams]=useSearchParams()
  const [query,setQuery]=useState('')
  const [genre,setGenre]=useState('')
  const [sort,setSort]=useState('')
  const grid=usePosterLayout()
  const live=shows.length>0
  const movies=live ? shows : dummyShowsData
  const selected=selectedMovies(movies,params)
  const genres=[...new Set(movies.flatMap(m=>m.genres.map(g=>g.name)))].sort()
  const results=movies.filter(m=>m.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!genre || m.genres.some(g=>g.name===genre)))
  if(sort==='rating') results.sort((a,b)=>b.vote_average-a.vote_average)
  if(sort==='short') results.sort((a,b)=>a.runtime-b.runtime)
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[])

  return <main className="planner">
    <header><h1>Movies</h1><Link to="/showtimes"><CalendarDays size={18}/>Showtimes</Link></header>
    {catalogState==='loading'?<p role="status">Loading films…</p>:<>
      {!live && <p>Sample films · Booking unavailable. <button onClick={fetchShows}>Check again</button></p>}
      <div className="finder">
        <label className="title-search"><Search size={19}/>
          <input type="search" aria-label="Search films" placeholder="Search by title" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <select aria-label="Genre" value={genre} onChange={e=>setGenre(e.target.value)}>
          <option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}
        </select>
        <select aria-label="Sort films" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="">Featured</option><option value="rating">Top rated</option><option value="short">Shortest first</option>
        </select>
      </div>
      <div className="posters" ref={grid}>
        {results.map(m=>{
          const picked=selected.includes(m)
          return <div key={m._id} className="min-w-0">
            <MovieCard movie={m} preview={!live}/>
            <button className="mark-film" aria-pressed={picked} disabled={!picked && selected.length===3}
              aria-label={'Compare '+m.title} onClick={()=>setParams(comparison(picked ? selected.filter(f=>f!==m):[...selected,m]),{replace:true})}>
              {picked ? <Check size={16}/> : <Plus size={16}/>}Compare
            </button>
          </div>
        })}
      </div>
      {!results.length && <p>No films match. <button onClick={()=>{setQuery('');setGenre('')}}>Clear filters</button></p>}
      {!!selected.length && <aside className="match-bar">
        <span>{selected.length} of 3 selected</span>
        <button onClick={()=>setParams({}, {replace:true})}>Clear</button>
        <Link className="ticket-link" to={'/compare?'+comparison(selected)}>Compare films</Link>
      </aside>}
    </>}
  </main>
}
