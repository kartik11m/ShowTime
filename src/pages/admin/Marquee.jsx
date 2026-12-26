import {Clapperboard,RefreshCw,Plus,TicketX} from 'lucide-react'
import {Link} from 'react-router-dom'
import {artwork,fallbackImage} from '../../lib/artwork'

export default function Marquee({title,caption,films=[],refresh,add,kind,children}){
  const posters=[...new Set(films.map(m=>m?.poster_path).filter(Boolean))].slice(0,3)
  const backdrop=films[0]?.backdrop_path || posters[0]
  return <header className="ops-marquee" data-kind={kind}>
    {backdrop && <img className="ops-still" key={backdrop} alt="" src={artwork(backdrop,'w780')} onError={fallbackImage}/>}
    <div className="ops-copy">
      <span><Clapperboard size={15}/> ShowTime / Cinema admin</span>
      <h1>{title}</h1>
      <p>{caption}</p>
      <div className="ops-actions">
        {add && <Link to="/admin/add-shows"><Plus size={16}/> Add shows</Link>}
        {refresh && <button aria-label={kind==='refunds'?'Refresh refunds':'Refresh data'} onClick={refresh}><RefreshCw size={15}/> Refresh</button>}
        {children}
      </div>
    </div>
    {kind==='refunds'?<div className="ops-pass" aria-hidden="true"><TicketX size={38}/>ShowTime<i/></div>:
      <div className="ops-reel" aria-hidden="true">{posters.map((src,i)=>
        <img key={src} style={{'--slot':i-(posters.length-1)/2}} alt="" src={artwork(src,'w185')} onError={fallbackImage}/>
      )}</div>}
  </header>
}
