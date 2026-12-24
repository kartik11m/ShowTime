import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useClerk } from '@clerk/clerk-react'
import { useAppContext } from '../context/AppContext'

export default function CheckTicket() {
  const token = useLocation().hash.slice(1)
  return <Gate key={token} token={token}/>
}

function Gate({token}) {
  const {user,axios,getToken} = useAppContext()
  const {openSignIn} = useClerk()
  const [ticket,setTicket] = useState(null)
  const [action,setAction] = useState('check')
  const owner = user?.id
  useEffect(() => {
    if (!owner || !action) return
    let active = true
    async function run() {
      const {data} = await axios.post('/api/admin/ticket',{token,admit:action==='admit'},
        {headers:{Authorization:'Bearer '+await getToken()},timeout:10000})
      if (active) setTicket({...data,owner})
    }
    run().catch(() => {
      if (active) setTicket({owner,message:'Could not verify ticket. Check again.'})
    }).finally(() => {if (active) setAction(null)})
    return () => {active=false}
  },[owner,action,axios,getToken,token])
  return <main className="wallet">
    <h1>Ticket check</h1>
    {!user ? <button onClick={()=>openSignIn()}>Sign in as staff</button> :
      action ? <p role="status">Checking ticket…</p> :
      ticket?.owner===owner && ticket.success ? <>
        <h2>{ticket.title}</h2>
        <p>{new Date(ticket.time).toLocaleString()} · Seats {ticket.seats.join(', ')}</p>
        {ticket.checkedIn ? <p role="status">Checked in</p> :
          <button className="ticket-link" onClick={()=>setAction('admit')}>Admit {ticket.seats.length}</button>}
      </> : <><p>{ticket?.message}</p><button onClick={()=>setAction('check')}>Check again</button></>}
  </main>
}
