export function localDay(date){
  const d=new Date(date)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}

export function filterTimes(rows,{day,after,before,party,film},now) {
  const start=after ? new Date(day+'T'+after).getTime() : 0
  const end=before ? new Date(day+'T'+before).getTime() : Infinity
  return rows.filter(row=>row.start>now && localDay(row.start)===day &&
    row.start>=start && row.end<=end && (!film || row.movieId===film) &&
    (!party || row.remaining>=Number(party)))
}

export function joinSchedule(movies,screenings){
  const index=new Map(movies.map(m=>[String(m._id),m]))
  return screenings.filter(s=>index.has(s.movieId)).map(s=>{
    const movie=index.get(s.movieId)
    const start=Date.parse(s.time)
    return {...s,movie,start,end:start+movie.runtime*60000}
  }).sort((a,b)=>a.start-b.start)
}

export function selectedMovies(movies,params){
  const ids=[...new Set(params.getAll('film'))]
  return ids.map(id=>movies.find(m=>String(m._id)===id)).filter(Boolean).slice(0,3)
}

export function comparison(movies){
  const params=new URLSearchParams()
  for(const m of movies) params.append('film',m._id)
  return params.toString()
}
