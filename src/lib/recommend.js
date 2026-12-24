export function recommend(catalog, favorites, history) {
  const known = new Set()
  const weights = new Map()
  function learn(movie, weight) {
    if (!movie) return
    known.add(movie._id)
    for (const {name} of movie.genres || []) {
      weights.set(name,(weights.get(name) || 0) + weight)
    }
  }
  favorites.forEach(movie => learn(movie,3))
  history.forEach(movie => learn(movie,2))
  return catalog.filter(movie => !known.has(movie._id)).map(movie => {
    const matches = movie.genres.map(g => g.name).filter(name => weights.has(name))
    matches.sort((a,b) => weights.get(b)-weights.get(a))
    return {movie,reason:matches[0],score:matches.reduce((n,name) => n+weights.get(name),0)}
  }).filter(item => item.score > 0)
    .sort((a,b) => b.score-a.score || b.movie.vote_average-a.movie.vote_average)
    .slice(0,5)
}
