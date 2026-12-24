import { useEffect, useState } from 'react'
import { useAppContext } from '../context/AppContext'
import { recommend } from '../lib/recommend'
import MovieCard from './MovieCard'

export default function Recommendations({history, preview=false, catalog}) {
  const {axios,user,getToken,shows,favoriteMovies} = useAppContext()
  const [profile,setProfile] = useState(null)
  const userId = user?.id
  useEffect(() => {
    if (history || !userId) return
    const controller = new AbortController()
    async function load() {
      const token = await getToken()
      const {data} = await axios.get('/api/user/history',{
        headers:{Authorization:'Bearer '+token},signal:controller.signal
      })
      if (!controller.signal.aborted && data.success) setProfile({userId,movies:data.movies})
    }
    load().catch(() => {}) // Favorites still work when history is unavailable.
    return () => controller.abort()
  },[history,axios,getToken,userId])
  if (!preview && !userId) return null
  const watched = history || (profile?.userId === userId ? profile?.movies : []) || []
  const picks = recommend(catalog || shows,preview ? [] : favoriteMovies,watched)
  if (!picks.length) return null
  return <section className="shelf picks">
    <header><h2>{preview ? 'Based on this film' : 'For you'}</h2></header>
    <div className="posters">{picks.map(({movie,reason}) =>
      <div key={movie._id} className="min-w-0">
        <MovieCard movie={movie} preview={preview}/>
        <p className="text-sm mt-2 text-amber-200">Because you like {reason.toLowerCase()}</p>
      </div>)}</div>
  </section>
}
