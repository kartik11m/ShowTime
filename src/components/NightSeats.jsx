import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, Eye, Ticket } from 'lucide-react'
import { seats } from '../lib/seats'
import Auditorium from './Auditorium'
import '../pages/seats.css'

import TicketCheckout from './TicketCheckout'

export default function NightSeats({data,act,busy}){
  const {screening,host,members,payment}=data
  const [map,setMap]=useState('2D')
  const [preview,setPreview]=useState(false)
  const [failed,setFailed]=useState(false)
  const fallback=useCallback(()=>{setMap('2D');setPreview(false);setFailed(true)},[])
  const reopen=host && !payment && <button disabled={busy} onClick={()=>{
    if(window.confirm('Reopen voting and clear all seat choices?')) act('reopen')
  }}>Reopen voting</button>
  if(!screening?.movie) return <p>Screening unavailable. {reopen}</p>
  const mine=members.find(m=>m.me).seat
  const selected=members.map(m=>m.seat).filter(Boolean)
  const taken=screening.occupied
  const conflict=selected.some(s=>taken.includes(s))
  const past=Date.parse(screening.time)<=Date.now()
  const ready=selected.length===members.length && !conflict && !past
  function pick(seat){
    if(busy || past || preview || taken.includes(seat) || (selected.includes(seat) && seat!==mine)) return
    act('seat',mine===seat?null:seat)
  }
  return <>
    <div className="night-line">
      <h2>{screening.movie.title}</h2>{reopen}
    </div>
    <p>{new Date(screening.time).toLocaleString()} · {import.meta.env.VITE_CURRENCY}{screening.price} per person</p>
    {payment ? <div className="night-payment">
      {payment==='paid' ? <><CheckCircle size={44}/><h2>Movie night confirmed</h2>
        <p>The host has one QR ticket for everyone. Arrive together.</p>
        {host && <Link className="ticket-link" to={'/my-bookings?booking='+data.bookingId}><Ticket size={17}/>View group ticket</Link>}</> :
        <><h2>Waiting for payment</h2>
          <p>The host pays once for all {selected.length} seats.</p>
          {host && data.resume && <a className="ticket-link" href={data.resume}>Resume checkout</a>}
          {host && !data.resume && <Link to="/my-bookings">Check my tickets</Link>}</>}
    </div> : past ? <p>This show has started. Ask the host to reopen voting.</p> :
      <section className="room night-room">
        <div className="room-head"><strong>{mine?'Your seat · '+mine:'Choose your seat'}</strong>
          <div className="map-switch">{['2D','3D'].map(label=>
            <button key={label} disabled={failed && label==='3D'} aria-pressed={map===label}
              onClick={()=>{setMap(label);setPreview(false)}}>{label}</button>)}</div>
        </div>
        {conflict && <p role="alert">Some seats were taken before checkout. Choose replacements for {selected.filter(s=>taken.includes(s)).join(', ')}.</p>}
        {map==='3D' ? <Auditorium selected={selected} occupied={taken} onPick={pick}
          view={preview?mine:null} onFailure={fallback}/> :
          <div className="seat-plan">
            <div>Screen</div>
            <div className="seat-grid">{seats.map(({id})=>{
              const owner=members.find(m=>m.seat===id)
              return <button key={id} disabled={busy || taken.includes(id) || (owner && !owner.me)}
                title={owner?.name} className={owner && !owner.me && !taken.includes(id)?'friend-seat':''}
                aria-pressed={mine===id} onClick={()=>pick(id)}>{id}</button>
            })}</div>
          </div>}
        <div className="legend"><span>Free</span><span>{map==='2D'?'Yours':'Group'}</span><span>Taken</span>{map==='2D' && <span>Friend</span>}</div>
        {mine && !failed && <button className="night-preview" onClick={()=>{setMap('3D');setPreview(!preview)}}>
          <Eye size={17}/>{preview?'Return to map':'Preview my view'}</button>}
        <p>Choices are shared every few seconds. Seats are reserved when the host starts checkout.</p>
        <div className="booking-bar"><strong>{selected.length} / {members.length} chosen</strong>
          {host ? <TicketCheckout key={screening.id} group seats={selected} price={screening.price}
            busy={busy} blocked={!ready} checkout={extras=>act('checkout',extras)}/> :
            <span>The host pays for the group.</span>}
        </div>
      </section>}
  </>
}
