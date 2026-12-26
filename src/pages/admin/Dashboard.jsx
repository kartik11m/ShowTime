import {createElement} from 'react'
import {useEffect,useState} from 'react'
import ScreeningDialog from './ScreeningDialog'
import Analytics from './Analytics'
import Collections from './Collections'
import {RefundSummary,Refunds} from './Refunds'
const payment=row=>row.showCancelled && !row.cancelledAt?'Cancelled':row.refundedAt?'Refunded':row.cancelledAt?'Cancelled':row.refundedCents?'Partial refund':row.isPaid?'Paid':'Pending'
import {Link} from 'react-router-dom'
import {Ticket,Users,CalendarDays,Wallet} from 'lucide-react'
import Marquee from './Marquee'
import {useAppContext} from '../../context/AppContext'
import {artwork,fallbackImage} from '../../lib/artwork'

const money=value=>Number(value).toLocaleString('en-US',{style:'currency',currency:'USD'})
const date=value=>value?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Unavailable'

export default function Dashboard({page='dashboard'}){
  const {axios,getToken}=useAppContext()
  const [data,setData]=useState(null)
  const [error,setError]=useState(false)
  const [refresh,setRefresh]=useState(0)
  const [updated,setUpdated]=useState(null)
  const [target,setTarget]=useState(null)
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState(page==='all-shows'?'Upcoming':'All')
  const overview=page==='dashboard'
  const bookings=page==='all-bookings'
  useEffect(()=>{
    const controller=new AbortController()
    let busy=false
    async function load(){
      if(busy) return
      busy=true
      try{
        const response=await axios.get('/api/admin/'+page,{
          params:overview || page==='collections'?{timezone:Intl.DateTimeFormat().resolvedOptions().timeZone}:undefined,
          signal:controller.signal,timeout:15000,headers:{Authorization:'Bearer '+await getToken()}
        })
        if(!response.data.success) throw Error()
        if(!controller.signal.aborted){
          setData(response.data)
          setUpdated(new Date())
          setError(false)
        }
      }catch{if(!controller.signal.aborted) setError(true)}
      finally{busy=false}
    }
    load()
    const poll=()=>{if(!document.hidden) load()}
    const timer=setInterval(poll,20000)
    document.addEventListener('visibilitychange',poll)
    return ()=>{
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange',poll)
    }
  },[page,refresh,axios,getToken,overview])
  if(page==='collections') return <Collections films={data?.films} error={error} updated={updated}
    reload={()=>setRefresh(n=>n+1)}/>
  if(page==='refunds') return <Refunds data={data} error={error} updated={updated}
    reload={()=>setRefresh(n=>n+1)}/>
  const stats=data?.dashboardData
  const shows=stats?.activeShows?.slice().sort((a,b)=>new Date(a.showDateTime)-new Date(b.showDateTime)) || data?.shows || []
  const rows=bookings?data?.bookings || []:shows
  const filtered=rows.filter(row=>{
    const show=bookings?row.show:row
    if(status!=='All' && status!==(bookings?payment(row):row.cancelledAt?'Cancelled':new Date(row.showDateTime)>=updated?'Upcoming':'Past')) return false
    return [row._id,row.user?.name,show?.movie?.title,date(show?.showDateTime),row.bookedSeats?.join(' ')]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  const next=shows[0]
  const caption=overview?(next?'Up next · '+(next.movie?.title || 'Screening')+' · '+date(next.showDateTime):'No upcoming screenings'):
    bookings?filtered.length+' bookings · '+filtered.reduce((sum,b)=>sum+(b.isPaid&&!b.cancelledAt?b.bookedSeats.length:0),0)+' active tickets':
    filtered.length+' screenings · '+new Set(filtered.map(s=>s.movie?._id).filter(Boolean)).size+' movies'
  return <>
    <Marquee title={overview?'Overview':bookings?'Bookings':'Screenings'} kind={page}
      caption={data?caption:'Loading…'} add={!bookings} refresh={()=>setRefresh(n=>n+1)}
      films={filtered.map(row=>bookings?row.show?.movie:row.movie)}/>
    {target && <ScreeningDialog target={target} close={()=>{setTarget(null);setRefresh(n=>n+1)}}/>}
    {error && <p role="alert">Update failed. Use refresh to retry.</p>}
    {!data?(!error && <p role="status">Loading…</p>):<>
      {stats && <Analytics stats={stats} updated={updated} stale={error} money={money}/>}
      {stats && <div className="ops-tools"><h2>Box office</h2><Link to="/admin/collections">Movie collections →</Link></div>}
      {stats && <div className="ops-stats">
        {[[Wallet,'Paid booking revenue',money(stats.totalRevenue)],[Ticket,'Paid bookings',stats.totalBookings],
          [CalendarDays,'Upcoming shows',shows.length],[Users,'Registered users',stats.totalUser]].map(([Icon,label,value])=>
            <section key={label}>{createElement(Icon,{size:20})}{label}<strong>{value}</strong></section>)}
      </div>}
      {stats?.refunds && <RefundSummary totals={stats.refunds} overview/>}
      {!bookings && <p className="text-sm text-gray-400 mb-3">Net income includes snacks booked with tickets, less refunds. Movie totals cover all screenings.</p>}
      <div className="ops-tools">
        {overview && <h2>Coming up</h2>}
        {overview?<Link to="/admin/list-shows">All screenings →</Link>:<>
          <input type="search" aria-label="Search records" placeholder={bookings?'Search customer, film, seat or reference':'Search movie or date'}
            value={query} onChange={e=>setQuery(e.target.value)}/>
          <select aria-label={bookings?'Payment status':'Screening dates'} value={status} onChange={e=>setStatus(e.target.value)}>
            {(bookings?['All','Paid','Pending','Cancelled','Refunded','Partial refund']:['Upcoming','Past','Cancelled','All']).map(s=><option key={s}>{s}</option>)}</select>
          <span>{filtered.length} results</span>
        </>}
      </div>
      {filtered.length?<div className={bookings||overview?"ops-table":"ops-table screening-table"}><table>
        <thead><tr>{(bookings?['Customer','Film','Showtime','Seats','Payment','Net paid']:['Film','Showtime','Show income','Movie total','Seats taken','Ticket price',...(overview?[]:['Manage'])]).map(label=><th key={label}>{label}</th>)}</tr></thead>
        <tbody>{(overview?filtered.slice(0,6):filtered).map(row=>{
          const show=bookings?row.show:row
          const movie=show?.movie
          const taken=Object.keys(show?.occupiedSeats || {}).length
          return <tr key={row._id}>
            {bookings && <td>{row.user?.name || 'Customer unavailable'}<small>{row._id}</small></td>}
            <td><div className="ops-film">{movie && <img loading="lazy" src={artwork(movie.poster_path,'w185')} alt="" onError={fallbackImage}/>}
              {movie?.title || 'Film unavailable'}</div></td>
            <td>{date(show?.showDateTime)}</td>
            {bookings?<><td>{row.bookedSeats.join(', ')}</td><td><span data-paid={row.isPaid}>{payment(row)}</span>{row.cancelledAt && <small>Refund · {row.refundState}</small>}</td><td>{money(row.isPaid?row.amount-Math.max(row.refundedCents||0,row.cancelCents||0)/100:0)}</td></>:
              <><td className="text-emerald-300">{row.showIncome==null?'—':money(row.showIncome)}</td>
              <td>{row.movieIncome==null?'—':money(row.movieIncome)}</td>
              <td>{taken} / 90<progress value={taken} max="90" aria-label="Seats taken"/></td><td>{money(row.showPrice)}</td>{!overview && <td>{row.cancelledAt?'Cancelled':new Date(row.showDateTime)<=updated?'Ended':<div className="manage-show"><button onClick={()=>setTarget({show:row,action:'edit'})}>Edit</button><button onClick={()=>setTarget({show:row,action:'cancel'})}>Cancel</button></div>}</td>}</>}
          </tr>
        })}</tbody>
      </table></div>:<p>No matching {bookings?'bookings':'screenings'}.</p>}
    </>}
  </>
}



