export const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')

export function rangeFor(period,key,offset=0){
  const start=new Date(key+'T12:00:00')
  if(period==='Monthly') start.setMonth(start.getMonth()+offset,1)
  else if(period==='Weekly') start.setDate(start.getDate()-(start.getDay()+6)%7+7*offset)
  else start.setDate(start.getDate()+offset)
  const end=new Date(start)
  if(period==='Monthly') end.setMonth(end.getMonth()+1,0)
  if(period==='Weekly') end.setDate(end.getDate()+6)
  const fmt=new Intl.DateTimeFormat(undefined,{month:'short',day:period==='Monthly'?undefined:'numeric',year:'numeric'})
  return {from:dateKey(start),to:dateKey(end),label:period==='Weekly'?fmt.formatRange(start,end):fmt.format(start)}
}

function totals(rows){
  const result={gross:0,tickets:0,refunds:0,pending:0}
  for(const row of rows){
    for(const key of Object.keys(result)) result[key]+=row[key]
  }
  return {...result,net:result.gross-result.refunds-result.pending}
}

export function filterFilms(films,{from,to}){
  return films.map(film=>{
    const shows=film.shows.flatMap(show=>{
      const days=show.days.filter(d=>d.day>=from && d.day<=to)
      return days.length?[{...show,...totals(days)}]:[]
    })
    return {...film,shows,...totals(shows)}
  })
}
