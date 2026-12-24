import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useClerk, useUser } from '@clerk/clerk-react'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle, Printer, Ticket } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import { dummyShowsData } from '../assets/assets'
import { artwork, fallbackImage } from '../lib/artwork'
import Recommendations from '../components/Recommendations'
import './tickets.css'

export default function MyBookings({preview=false}) {
  const {isLoaded,user}=useUser()
  const {openSignIn}=useClerk()
  const [params]=useSearchParams()
  const ref=params.get('booking')
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[ref])
  if (preview) return <Sample/>
  if (!isLoaded) return <main className="wallet">Loading tickets…</main>
  if (!user) return <main className="wallet"><h1>My tickets</h1>
    <button className="ticket-link" onClick={()=>openSignIn()}>Sign in to see your tickets</button></main>
  return <Wallet key={user.id+ref} reference={ref}/>
}

function Sample() {
  const {id}=useParams()
  const {state}=useLocation()
  const movie=dummyShowsData.find(m=>String(m._id)===id)
  if (!movie || !Array.isArray(state?.seats)) return <main className="wallet">
    <Link to="/">Choose a sample movie</Link></main>
  const item={_id:'DEMO',bookedSeats:state.seats,show:{movie}}
  return <>
    <main className="wallet">
      <Link to={'/preview/'+id+'/auditorium'}>← Auditorium</Link>
      <h1>Ticket preview</h1>
      <p>Demo only. No payment or reservation was made.</p>
      <Pass item={item} demo/>
    </main>
    <Recommendations catalog={dummyShowsData} preview history={[movie]}/>
  </>
}

function Wallet({reference}) {
  const {axios,getToken}=useAppContext()
  const [bookings,setBookings]=useState(null)
  const [refresh,setRefresh]=useState(0)
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    let timer, attempts=0
    const controller=new AbortController()
    async function load(){
      try {
        const {data}=await axios.get('/api/user/bookings',{signal:controller.signal,
          timeout:10000,headers:{Authorization:'Bearer '+await getToken()}})
        if (controller.signal.aborted) return
        if (!data.success) throw new Error()
        setBookings(data.bookings)
        if (reference && !data.bookings.some(b=>b._id===reference && b.isPaid)) {
          if (++attempts<12) {
            setStatus('checking')
            timer=setTimeout(load,2500)
          } else setStatus('pending')
        } else setStatus('ready')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    load()
    return ()=>{controller.abort();clearTimeout(timer)}
  },[axios,getToken,reference,refresh])
  const confirmed=bookings?.find(b=>b._id===reference && b.isPaid)
  const ordered=confirmed ? [confirmed,...bookings.filter(b=>b!==confirmed)] : bookings
  return <>
    <main className="wallet">
      <h1>{confirmed ? 'Booking confirmed' : 'My tickets'}</h1>
      <Link className="ticket-link my-4" to="/snacks">Order snacks & drinks</Link>
      <div role="status">
        {confirmed && <p className="confirmed"><CheckCircle/>Payment received · {confirmed.bookedSeats.length} {confirmed.bookedSeats.length===1 ? 'seat' : 'seats'} reserved</p>}
        {status==='loading' && 'Loading tickets…'}
        {status==='checking' && 'Waiting for payment confirmation…'}
        {status==='pending' && 'Payment has not been confirmed. Check again before making another payment.'}
        {status==='error' && 'Could not refresh your bookings.'}
        {['pending','error'].includes(status) && <button className="underline ml-2" onClick={()=>{
          setStatus('loading');setRefresh(n=>n+1)
        }}>Refresh</button>}
      </div>
      {ordered?.length===0 && !reference && <p>No bookings yet. <Link to="/movies">Browse movies</Link></p>}
      {ordered?.map(item=><Pass key={item._id+item.isPaid} item={item} returning={item._id===reference}/>)}
      {ordered?.length>0 && <button className="refresh" onClick={()=>setRefresh(n=>n+1)}>Refresh bookings</button>}
    </main>
    {bookings && <Recommendations history={bookings.filter(b=>b.isPaid).map(b=>b.show?.movie)}/>}
  </>
}

function Pass({item,demo=false,returning=false}) {
  const movie=item.show?.movie
  const date=new Date(item.show?.showDateTime)
  const ended=!demo && movie && date.getTime()+movie.runtime*60000<=Date.now()
  const active=item.isPaid && movie && !ended && !item.checkedInAt && item.ticketToken
  const code=demo ? 'SHOWTIME DEMO - NOT VALID FOR ENTRY' :
    active ? location.origin+'/ticket-check#'+item.ticketToken : null
  const label=demo ? 'Sample ticket' : !movie ? 'Show unavailable' : item.checkedInAt ?
    'Checked in' : ended ? 'Screening ended' : item.isPaid ? 'Paid' : 'Payment pending'
  function print(e) {
    const pass=e.currentTarget.closest('article')
    pass.classList.add('printing')
    window.addEventListener('afterprint',()=>pass.classList.remove('printing'),{once:true})
    window.print()
  }
  return <article className="pass">
    <div className="pass-body">
      {movie && <img className="pass-art" src={artwork(movie.backdrop_path)} alt="" onError={fallbackImage}/>}
      <div className="pass-brand"><Ticket/>ShowTime <span>{label}</span></div>
      <h2>{movie?.title || 'Movie unavailable'}</h2>
      <dl>
        <div><dt>Date</dt><dd>{demo ? 'Demo' : movie ? date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—'}</dd></div>
        <div><dt>Showtime</dt><dd>{demo ? '7:30 PM' : movie ? date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}) : '—'}</dd></div>
        <div><dt>Seats</dt><dd>{item.bookedSeats.join(', ')}</dd></div>
      </dl>
      <div className="pass-ref">Ref {item._id} {!demo && <b>{import.meta.env.VITE_CURRENCY}{Number(item.amount).toFixed(2)}</b>}</div>
    </div>
    <div className="stub">
      {code ? <>
        <QRCodeSVG value={code} size={156} marginSize={4} level="M" title={demo?'Demo QR':'Group ticket QR'}/>
        <strong>{demo ? 'Not valid for entry' : 'Admit '+item.bookedSeats.length}</strong>
        <button onClick={print}><Printer size={16}/>Print / Save PDF</button>
      </> : <>
        <strong>{!item.isPaid && movie && !ended ? 'Awaiting payment' : label}</strong>
        {!returning && !item.isPaid && !ended && movie && item.paymentLink &&
          <a className="ticket-link" href={item.paymentLink}>Resume payment</a>}
      </>}
    </div>
  </article>
}
