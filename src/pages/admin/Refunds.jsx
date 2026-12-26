import {useRef,useState} from 'react'
import toast from 'react-hot-toast'
import {useAppContext} from '../../context/AppContext'
import {Link} from 'react-router-dom'
import {TicketX,Undo2,Hourglass,Wallet} from 'lucide-react'
import Marquee from './Marquee'

const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const amount=cents=>usd.format(cents/100)
const date=value=>value?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'—'
const states={review:'Needs review',queued:'Queued',pending:'Processing',sent:'Refund sent',full:'Fully refunded',partial:'Partial refund'}

export function RefundSummary({totals,overview}){
  return <>
    <div className="ops-tools">
      {overview?<h2>Cancellations & refunds</h2>:<span>All-time totals · {totals.cancellations} cancelled bookings</span>}
      {overview?<Link to="/admin/refunds">View refunds →</Link>:<span>Fees exclude snacks</span>}
    </div>
    <div className="ops-stats refund-stats">
      <section><TicketX size={20}/>Cancelled tickets<strong>{totals.tickets}</strong></section>
      <section><Undo2 size={20}/>Total refunded<strong>{amount(totals.refunded)}</strong></section>
      <section><Hourglass size={20}/>Outstanding refunds<strong>{amount(totals.outstanding)}</strong></section>
      <section><Wallet size={20}/>Cancellation fees retained<strong>{amount(totals.fees)}</strong></section>
    </div>
  </>
}

function Review({row,reload}){
  const dialog=useRef(null)
  const {axios,getToken}=useAppContext()
  const [busy,setBusy]=useState(false)
  async function retry(){
    if(busy || !row.canRetry) return
    setBusy(true)
    try{
      await axios.post('/api/admin/refunds/'+row.id+'/retry',{attempt:row.attempt},{
        timeout:25000,headers:{Authorization:'Bearer '+await getToken()}
      })
      toast.success('Retry submitted. Check the updated refund status.')
    }catch(error){
      toast.error(error.response?.data?.message || 'Retry unconfirmed. Check the latest status before trying again.')
    }finally{
      dialog.current?.close()
      setBusy(false)
      reload()
    }
  }
  return <>
    <button className="ml-3 underline underline-offset-4" onClick={()=>dialog.current.showModal()}>Review</button>
    <dialog ref={dialog} className="ops-review" aria-label="Review refund" onCancel={e=>{if(busy)e.preventDefault()}}>
      <h2>Review refund</h2>
      <p>{row.customer} · {row.film} · {row.seats.join(', ')}</p>
      <p>Booking {row.id}</p>
      <p>Cancelled {date(row.cancelledAt)}</p>
      <p>Reason · {(row.issue || 'No failure details available').replaceAll('_',' ')}</p>
      {row.attempt>0 && <p>Retries · {row.attempt} · Last attempt {date(row.retriedAt)}</p>}
      <strong>{amount(row.outstanding)} outstanding</strong>
      <p>{row.canRetry?'Retry this amount to the original payment method? ShowTime will email the customer after Stripe confirms success.':'Check this payment in Stripe. A new refund cannot be issued here.'}</p>
      <footer>
        <button disabled={busy} onClick={()=>dialog.current.close()}>Close</button>
        {row.canRetry && <button disabled={busy} onClick={retry}>{busy?'Checking Stripe…':'Retry '+amount(row.outstanding)}</button>}
      </footer>
    </dialog>
  </>
}

export function Refunds({data,error,updated,reload}){
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('')
  const rows=data?.rows.filter(row=>(!status || row.state===status) &&
    [row.customer,row.id,row.film,...row.seats].join(' ').toLowerCase().includes(query.trim().toLowerCase())) || []
  return <>
    <Marquee title="Cancellations & refunds" kind="refunds" refresh={reload}
      caption={data?(data.totals.review?data.totals.review+' awaiting review':'No refunds awaiting review'):'Loading…'}>
      {data?.totals.review>0 && <button onClick={()=>{setQuery('');setStatus('review')}}>Review queue</button>}
    </Marquee>
    {error && <p role="alert">Couldn’t update refunds. Use refresh to retry.</p>}
    {!data && !error && <p role="status">Loading refunds…</p>}
    {data && <>
      <RefundSummary totals={data.totals}/>
      <div className="ops-tools">
        <input type="search" aria-label="Search refunds" placeholder="Customer, film, seat or booking ID" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="Refund status" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
        {data.totals.review>0 && <button className="text-rose-300 underline" onClick={()=>{setQuery('');setStatus('review')}}>{data.totals.review} need review</button>}
        <span>{rows.length} results · Updated {updated?.toLocaleTimeString()}</span>
      </div>
      {rows.length?<div className="ops-table"><table>
        <thead><tr>{['Customer / booking','Film / showtime','Seats','Cancelled','Refund status','Refunded','Outstanding','Fee retained'].map(label=><th key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.id}>
          <td>{row.customer || 'Customer unavailable'}<small>{row.id}</small></td>
          <td>{row.film || 'Film unavailable'}<small>{date(row.showtime)}</small></td>
          <td>{row.seats.join(', ')}</td><td>{date(row.cancelledAt)}</td>
          <td><span className="refund-state" data-state={row.state}>{states[row.state]}</span>
            {row.state==='review' && <Review key={row.attempt} row={row} reload={reload}/>}
            {row.attempt>0 && <small>Retries · {row.attempt}</small>}</td>
          <td>{amount(row.refunded)}</td><td>{amount(row.outstanding)}</td><td>{amount(row.fee)}</td>
        </tr>)}</tbody>
      </table></div>:<p>{data.rows.length?'No records match these filters.':'No cancellations or refunds yet.'}</p>}
    </>}
  </>
}
