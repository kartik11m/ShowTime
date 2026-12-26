import {useEffect,useState,useRef} from 'react'
import {Link} from 'react-router-dom'
import toast from 'react-hot-toast'
import {useSocial} from '../lib/useSocial'
import {artwork,fallbackImage} from '../lib/artwork'
import './friends.css'

export default function Friends(){
 const api=useSocial()
 const [data,set]=useState(null)
 const [error,warn]=useState('')
 const [code,input]=useState('')
 const [room,pick]=useState('')
 const [draft,edit]=useState(null)
 const version=useRef(0)
 useEffect(()=>{
   let active=true
   async function load(){
     const id=++version.current
     try{
       const d=await api({action:'load'})
       if(active&&id===version.current){set(d);warn('')}
     }catch{if(active)warn('Could not refresh. Retrying…')}
   }
   load()
   const timer=setInterval(()=>{if(!document.hidden)load()},20000)
   return ()=>{active=false;clearInterval(timer)}
 },[api])
 async function send(action,props={}){
   const id=++version.current
   try{
     const d=await api({action,...props})
     if(id===version.current)set(d)
     if(action==='profile')edit(null)
     if(action==='request')input('')
     if(['request','invite','profile'].includes(action))toast.success(action==='profile'?'Profile saved':'Sent')
   }catch(e){toast.error(e.response?.data?.message||'Please try again')}
 }
 if(!data)return <main className="club">{error||'Opening your circle…'}</main>
 const {friends,me,rooms,stamps,alerts,favorites}=data
 const count=stamps.length
 const badges=[[1,'First screening','🎟️'],[3,'Triple feature','🍿'],[5,'Regular','🎬'],[10,'Premiere club','🏆']]
 const chosen=rooms.find(r=>r.id===room)||rooms[0]
 return <main className="club">
  <header><div><small>SHOWTIME / SOCIAL</small><h1>My circle</h1></div><Link to="/night">Plan a night →</Link><Link to="/watch">Watch together →</Link></header>
  {error&&<p role="alert">{error}</p>}
  <div className="club-grid">
   <section className="club-id">
    <small>MY PROFILE · FRIEND CODE</small>
    <h2>{me.name}</h2><p>{me.bio}</p>
    <button onClick={()=>navigator.clipboard.writeText(me.code).then(()=>toast.success('Copied')).catch(()=>toast.error('Copy the code manually'))}>{me.code} · Copy</button>
    <button onClick={()=>edit(draft?null:me)}>{draft?'Close':'Edit profile'}</button>
    {draft&&<form onSubmit={e=>{e.preventDefault();send('profile',{name:draft.name,bio:draft.bio||'',preferences:draft.genres})}}>
      <input required aria-label="Name" maxLength={32} value={draft.name} onChange={e=>edit({...draft,name:e.target.value})}/>
      <input placeholder="A little about you" maxLength={140} value={draft.bio||''} onChange={e=>edit({...draft,bio:e.target.value})}/>
      <p>Choose up to six genres for compatibility.</p>
      {data.genres.map(g=><button type="button" key={g} aria-pressed={draft.genres.includes(g)} disabled={draft.genres.length>=6&&!draft.genres.includes(g)}
       onClick={()=>edit({...draft,genres:draft.genres.includes(g)?draft.genres.filter(x=>x!==g):[...draft.genres,g]})}>{g}</button>)}
      <button className="accent">Save profile</button>
    </form>}
    <h2>Cinema DNA</h2>
    <p>My picks · {me.genres.join(' / ')||'Edit profile to choose'}</p>
    <p>Most booked · {favorites.join(' / ')||'No past bookings yet'}</p>
    <p>Matches compare your chosen genres. Friends see your profile and online status.</p>
   </section>
   <section><small>FRIEND LIST</small>
    <form onSubmit={e=>{e.preventDefault();send('request',{code})}}>
     <input required placeholder="Enter friend code" value={code} onChange={e=>input(e.target.value)}/><button className="accent">Add friend</button>
    </form>
    {chosen&&<label>Invite to <select value={chosen.id} onChange={e=>pick(e.target.value)}>{rooms.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>}
    {!friends.length&&<p>Share your code with friends to get started.</p>}
    {friends.map(f=><article key={f.code}>
     <strong>{f.name}</strong> · {f.status==='friend'?(f.online?'🟢 Online':'Offline'):f.status==='sent'?'Request sent':'Wants to connect'}
     <p>{f.bio}</p><p>{f.genres.join(' · ')}</p>
     {f.match!=null&&<small>{f.match}% MATCH </small>}
     {f.status==='received'&&<button onClick={()=>send('accept',{code:f.code})}>Accept</button>}
     {chosen&&f.status==='friend'&&<button onClick={()=>send('invite',{code:f.code,room:chosen.id})}>Invite</button>}
     <button onClick={()=>{if(f.status!=='friend'||confirm('Remove this friend?'))send('remove',{code:f.code})}}>{f.status==='friend'?'Remove':f.status==='sent'?'Withdraw':'Decline'}</button>
     {f.invites?.map(i=><Link key={i.invite} to={(i.watch?'/watch#':'/night#')+i.invite}>Join {i.title} →</Link>)}
    </article>)}
   </section>
  </div>
  <section><h2>Seat alerts</h2><p>Alerts run while ShowTime is open. Availability can change before checkout.</p>
   {alerts.map(a=><article key={a.id}>{a.title} · {new Date(a.time).toLocaleString()} · {a.seats.join(', ')||'Any seat'}
    <Link to={'/movies/'+a.movieId+'/'+a.time.slice(0,10)} state={{showId:a.id}}>{a.ready?'Available →':'Waiting · View map'}</Link>
    <button onClick={()=>send('unwait',{show:a.id})}>Remove</button></article>)}
  </section>
  <section><small>{count} STAMPS · {count*100} XP</small><h2>Movie passport</h2>
   <p>Past paid bookings unlock collectible badges and passport colors.</p>
   <div className="stamps">{badges.map(([n,label,icon])=><div key={n} style={{opacity:count>=n?1:.55}}>{icon} {label}<br/>{count>=n?'Unlocked':n+' stamps'}</div>)}</div>
   <div className="stamps">{stamps.map((s,i)=><figure key={i} style={{borderColor:count>=10?'gold':count>=5?'#8dfddd':count>=3?'#cd9cff':'#ff7185'}}>
     <img loading="lazy" alt="" src={artwork(s.poster,'w342')} onError={fallbackImage}/>{s.title}<p>{new Date(s.date).toLocaleDateString()}</p>
   </figure>)}</div>
  </section>
 </main>
}
