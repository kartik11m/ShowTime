import {useState} from 'react'
import './analytics.css'

const metrics={revenue:'Revenue',bookings:'Bookings',seats:'Seats sold'}
const pad=n=>String(n).padStart(2,'0')
const shortDate=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'})

export default function Analytics({stats,updated,stale,money}){
  const [range,setRange]=useState(7)
  const [metric,setMetric]=useState('revenue')
  const [selected,select]=useState(null)
  if(!stats.daily) return <p>Analytics unavailable. Check the dashboard API.</p>
  const format=value=>metric==='revenue'?money(value):value.toLocaleString()
  const days=Array.from({length:range},(_,i)=>{
    const date=new Date(updated)
    date.setDate(date.getDate()+i+1-range)
    const id=[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')
    return {date,id,revenue:0,seats:0,bookings:0,...stats.daily.find(row=>row._id===id)}
  })
  const peak=Math.max(1,...days.map(day=>day[metric]))
  const total=days.reduce((sum,day)=>sum+day[metric],0)
  const active=days.find(day=>day.id===selected) || days.at(-1)
  const describe=d=>shortDate(d.date)+' · '+money(d.revenue)+' · '+d.bookings+' bookings · '+d.seats+' seats'
  return <div className="box-office">
    <section>
      <header>
        <div>{Object.entries(metrics).map(([key,label])=>
          <button key={key} aria-pressed={metric===key} onClick={()=>setMetric(key)}>{label}</button>)}</div>
        <select aria-label="Reporting period" value={range} onChange={e=>{setRange(Number(e.target.value));select(null)}}>
          {[7,14,30].map(n=><option key={n} value={n}>Last {n} days</option>)}
        </select>
      </header>
      <strong key={metric+total}>{format(total)}</strong>
      <p>Paid bookings by order date · Includes today</p>
      <div className="sales-bars" key={range} onMouseLeave={()=>select(null)}>
        {days.map((day,i)=><button key={day.id} aria-label={describe(day)} aria-pressed={day===active}
          onMouseEnter={()=>select(day.id)} onFocus={()=>select(day.id)} onClick={()=>select(day.id)}>
          <i style={{height:Math.max(2,100*day[metric]/peak)+'%',animationDelay:i*16+'ms'}}/>
        </button>)}
      </div>
      <div className="sales-axis"><span>{shortDate(days[0].date)}</span><span>{shortDate(days[Math.floor(range/2)].date)}</span>Today</div>
      <output>{describe(active)}</output>
    </section>
    <section>
      <h2>Latest paid bookings</h2>
      <p className={stale?'':'sales-live'}>{stale?'Last successful update':'Updated'} {updated.toLocaleTimeString()}</p>
      {stats.latest?.length?stats.latest.map(order=><article key={order._id}>
        <div><b>{order.show?.movie?.title || 'Film unavailable'}</b>
        <p>{new Date(order.createdAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} · {order.seats} {order.seats===1?'seat':'seats'}</p></div>
        {money(order.amount)}
      </article>):<p>No paid bookings yet.</p>}
    </section>
  </div>
}
