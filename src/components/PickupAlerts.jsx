import {useContext,useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {Bell,BellRing,Popcorn,Volume2,VolumeX,X} from 'lucide-react'
import {useAppContext} from '../context/AppContext'
import {PickupContext} from '../context/pickup'
import './pickupAlerts.css'

function chime(ctx){
  if(ctx?.state!=='running') return
  for(const [delay,hz] of [[0,880],[.12,1320]]){
    const tone=ctx.createOscillator(),gain=ctx.createGain()
    const start=ctx.currentTime+delay
    tone.frequency.value=hz
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(.085,start+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,start+.48)
    tone.connect(gain).connect(ctx.destination)
    tone.start(start)
    tone.stop(start+.5)
  }
}

export function PickupSettings(){
  const settings=useContext(PickupContext)
  if(!settings.toggleSound) return null
  const {sound,notify,toggleSound,toggleBrowser,note}=settings
  return <div className="pickup-settings">
    <button aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2/>:<VolumeX/>}Pickup sound</button>
    <button aria-pressed={notify} onClick={toggleBrowser}>{notify?<BellRing/>:<Bell/>}Browser alerts</button>
    {note && <small role="status">{note}</small>}
  </div>
}

export default function PickupAlerts({children}){
  const {user,axios,getToken}=useAppContext()
  const {pathname,search}=useLocation()
  const owner=user?.id
  const prefix='pickup.'+owner+'.'
  const audio=useRef(null)
  const [sound,setSound]=useState(()=>localStorage.getItem('pickup.sound')!=='off')
  const [enabled,setEnabled]=useState(null)
  const [note,setNote]=useState('')
  const [feed,setFeed]=useState({})
  const [alerts,setAlerts]=useState([])
  const notify=!!owner && window.Notification?.permission==='granted' &&
    (enabled?.owner===owner?enabled.on:localStorage.getItem(prefix+'push')==='on')
  const preferences=useRef({})
  useEffect(()=>{preferences.current={sound}},[sound])
  useEffect(()=>{
    if(!owner || !sound || !window.AudioContext) return
    function unlock(){
      audio.current ??= new AudioContext()
      if(audio.current.state==='suspended') audio.current.resume().catch(()=>{})
    }
    window.addEventListener('pointerdown',unlock)
    window.addEventListener('keydown',unlock)
    return ()=>{
      window.removeEventListener('pointerdown',unlock)
      window.removeEventListener('keydown',unlock)
      audio.current?.close()
      audio.current=null
    }
  },[sound,owner])

  function toggleSound(){
    localStorage.setItem('pickup.sound',sound?'off':'on')
    if(!sound && window.AudioContext){
      audio.current=new AudioContext()
      audio.current.resume().then(()=>chime(audio.current)).catch(()=>{})
    }
    setSound(!sound)
  }
  async function toggleBrowser(){
    try{
      if(!window.Notification || !window.PushManager || !navigator.serviceWorker) throw Error()
      if(!notify && await Notification.requestPermission()!=='granted'){
        setNote('Allow notifications in your browser settings to enable alerts.')
        return
      }
      const headers={Authorization:'Bearer '+await getToken()}
      await navigator.serviceWorker.register('/pickup-worker.js')
      const registration=await navigator.serviceWorker.ready
      let subscription=await registration.pushManager.getSubscription()
      if(notify){
        if(subscription){
          await axios.post('/api/snacks/push',{endpoint:subscription.endpoint,remove:true},{headers})
          await subscription.unsubscribe()
        }
      }else{
        const {data}=await axios.get('/api/snacks/push/key',{headers})
        if(!data.key){
          setNote('Push notifications are unavailable on this server.')
          return
        }
        subscription ??= await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:data.key})
        await axios.post('/api/snacks/push',subscription.toJSON(),{headers})
      }
      localStorage.setItem(prefix+'push',notify?'off':'on')
      setEnabled({owner,on:!notify})
      setNote(notify?'Browser alerts off.':'Pickup alerts can arrive when ShowTime is closed.')
    }catch{setNote('Browser alerts unavailable here. In-app alerts still work.')}
  }

  useEffect(()=>{
    if(!owner) return
    const controller=new AbortController()
    const {signal}=controller
    let timer,cursor
    async function listen(){
      try{
        const token=await getToken()
        const {data}=await axios.get('/api/snacks/tracking',{signal,timeout:23000,
          params:{after:cursor},headers:{Authorization:'Bearer '+token}})
        if(signal.aborted) return
        cursor=data.cursor
        setFeed({owner,tracking:data.statuses})
        const fresh=[]
        for(const [code,status] of Object.entries(data.statuses)){
          if(status!=='ready') continue
          const key=prefix+'seen.'+code
          if(localStorage.getItem(key)) continue
          localStorage.setItem(key,'1')
          fresh.push({owner,code})

        }
        if(fresh.length && preferences.current.sound) chime(audio.current)
        setAlerts(old=>[...old.filter(a=>a.owner===owner && data.statuses[a.code]==='ready'),...fresh])
        timer=setTimeout(listen,cursor?250:4000)
      }catch{
        if(signal.aborted) return
        setFeed(old=>({...old,offline:true}))
        timer=setTimeout(listen,5000)
      }
    }
    listen()
    return ()=>{
      controller.abort()
      clearTimeout(timer)
    }
  },[owner,axios,getToken,prefix,pathname,search])

  const current=alerts.find(a=>a.owner===owner)
  const dismiss=()=>setAlerts(old=>old.filter(a=>a!==current))
  return <PickupContext.Provider value={owner?{tracking:feed.owner===owner?feed.tracking:{},
    offline:feed.offline,sound,notify,note,toggleBrowser,toggleSound}:{tracking:{}}}>
    {children}
    {current && <aside key={current.code} className="pickup-alert" role="status">
      <Popcorn size={32}/>
      <div><strong>Snacks ready!</strong><p>Popcorn counter · {current.code}</p>
        <Link to="/snacks?orders=1" onClick={dismiss}>View pickup order →</Link></div>
      <button onClick={dismiss} aria-label="Dismiss pickup alert"><X size={18}/></button>
    </aside>}
  </PickupContext.Provider>
}
