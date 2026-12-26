import {useRef,useState} from 'react'
import {useAppContext} from '../context/AppContext'
import toast from 'react-hot-toast'

const money=cents=>'$'+(cents/100).toFixed(2)

export default function Cancellation({item,refresh}){
  const dialog=useRef(null)
  const [busy,setBusy]=useState(false)
  const {axios,getToken}=useAppContext()
  const {tickets,cents,percent,policy}=item.cancellation

  async function confirm(){
    if(busy || !cents) return
    setBusy(true)
    try{
      const {data}=await axios.post('/api/booking/'+item._id+'/cancel',{cents,percent},{
        timeout:30000,headers:{Authorization:'Bearer '+await getToken()}
      })
      if(!data.success) throw Error()
      dialog.current?.close()
      refresh(true)
      toast.success('Ticket cancelled. Seats released.')
    }catch(error){
      dialog.current?.close()
      toast.error(error.response?.data?.message || 'Check your ticket status before trying again.')
      refresh(false)
    }finally{setBusy(false)}
  }
  return <>
    <button className="text-rose-800 underline underline-offset-4" onClick={()=>dialog.current.showModal()}>
      {cents?'Cancel ticket':'Refund policy'}
    </button>
    <dialog className="refund-sheet" ref={dialog} aria-label="Ticket refund" onCancel={e=>{if(busy)e.preventDefault()}}>
      <h3>{cents?'Cancel this booking?':'Cancellation closed'}</h3>
      <p>{item.show.movie.title} · {new Date(item.show.showDateTime).toLocaleString()}</p>
      <p>All seats · {item.bookedSeats.join(', ')}</p>
      <table>
        <thead><tr><th>Before showtime</th><th>Refund</th><th>You get</th></tr></thead>
        <tbody>{policy.map(({hours,percent:rate},i)=>
          <tr key={hours} data-current={rate===percent}>
            <td>{!i?hours+'h or more':hours?hours+'h to under '+policy[i-1].hours+'h':'Under 1h'}</td>
            <td>{rate}%</td><td>{money(Math.round(tickets*rate/100))}</td>
          </tr>)}</tbody>
      </table>
      {cents>0 && <>
        <p>Ticket price {money(tickets)} · Cancellation fee {money(tickets-cents)}</p>
        <strong>{money(cents)} back to your original payment method</strong>
        <p>All listed seats will be released immediately. This cannot be undone.</p>
        {!!item.snackTotal && <p>Snacks ({money(item.snackTotal)}) stay available for pickup and are excluded from this refund.</p>}
      </>}
      <footer>
        <button disabled={busy} onClick={()=>dialog.current.close()}>Keep ticket</button>
        {cents>0 && <button disabled={busy} onClick={confirm}>{busy?'Cancelling…':'Confirm cancellation'}</button>}
      </footer>
    </dialog>
  </>
}
