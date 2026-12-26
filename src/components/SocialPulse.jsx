import {useEffect} from 'react'
import {useSocial} from '../lib/useSocial'
import {useAppContext} from '../context/AppContext'
import toast from 'react-hot-toast'

export function SocialPulse(){
 const api=useSocial()
 const {navigate}=useAppContext()
 useEffect(()=>{
   let active=true,shown=new Set()
   async function pulse(){
     if(document.hidden)return
     try{
       const {alerts}=await api({action:'pulse'})
       if(!active)return
       const next=new Set()
       for(const a of alerts.filter(a=>a.ready)){
         next.add(a.id)
         if(!shown.has(a.id))toast(t=><button onClick={()=>{toast.dismiss(t.id);navigate('/friends')}}>Seats available · {a.title} → View alerts</button>,{duration:9000})
       }
       shown=next
     }catch{/* Retry on next heartbeat. */}
   }
   pulse()
   const interval=setInterval(pulse,25000)
   document.addEventListener('visibilitychange',pulse)
   return ()=>{active=false;clearInterval(interval);document.removeEventListener('visibilitychange',pulse)}
 },[api,navigate])
 return null
}
export function WaitButton({show,seats=[]}){
 const {user}=useAppContext()
 const api=useSocial()
 return <button type="button" className="ticket-link" onClick={async()=>{
   if(!user)return toast.error('Sign in for seat alerts.')
   try{
     await api({action:'wait',show,seats})
     toast.success('Alert saved. Manage it in Friends.')
   }catch(e){toast.error(e.response?.data?.message||'Could not save alert.')}
 }}>{seats.length?'Alert me · '+seats.join(', '):'Join waitlist'}</button>
}
