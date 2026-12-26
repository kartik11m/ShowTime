import {useEffect,useRef,useState} from 'react'
import {Volume2,VolumeX,Pause,Play,ExternalLink} from 'lucide-react'
import {useAppContext} from '../context/AppContext'
import {loadPlayer} from '../lib/useHeroTrailer'

export default function ScreenTrailer({movieId,hall,stage}){
 const {axios}=useAppContext()
 const player=useRef(null)
 const [key,setKey]=useState(null)
 const [status,setStatus]=useState('loading')
 const [muted,setMuted]=useState(true)
 const [paused,setPaused]=useState(false)
 const [attempt,setAttempt]=useState(0)
 const pauseRef=useRef(false)
 useEffect(()=>{
   if(!movieId||!hall)return
   const controller=new AbortController()
   const {signal}=controller
   let instance,attached=false,deadline
   setKey(null);setStatus('loading');setMuted(true);setPaused(false);pauseRef.current=false
   async function start(){
     const {data}=await axios.get('/api/show/'+movieId+'/trailer',{signal,timeout:10000})
     if(signal.aborted)return
     if(!data.key){setStatus('unavailable');return}
     setKey(data.key)
     const Player=await loadPlayer(signal)
     if(signal.aborted)return
     const wrapper=document.createElement('div')
     wrapper.style.cssText='width:1280px;height:720px;pointer-events:none;background:#08060d;overflow:hidden'
     const target=document.createElement('div')
     wrapper.append(target)
     hall.attachScreen(wrapper)
     attached=true
     // Keep the iframe connected and visible while YouTube initializes.
     hall.showScreen(true)
     deadline=setTimeout(()=>{
       if(!signal.aborted){hall.showScreen(false);setStatus('unavailable')}
     },15000)
     instance=new Player(target,{
       host:'https://www.youtube-nocookie.com',videoId:data.key,width:1280,height:720,
       playerVars:{controls:0,mute:1,playsinline:1,disablekb:1,rel:0,origin:location.origin},
       events:{
         onReady:({target})=>{
           if(signal.aborted)return
           clearTimeout(deadline)
           player.current=target;hall.showScreen(true);target.mute();target.playVideo()
           deadline=setTimeout(()=>{
             if(!signal.aborted){hall.showScreen(false);setStatus('unavailable')}
           },12000)
         },
         onStateChange:({data:state,target})=>{
           if(signal.aborted)return
           if(state===1){clearTimeout(deadline);hall.showScreen(true);setStatus('playing')}
           if(state===0&&!pauseRef.current){target.seekTo(0,true);target.playVideo()}
         },
         onError:()=>{clearTimeout(deadline);if(!signal.aborted){hall.showScreen(false);setStatus('unavailable')}}
       }
     })
   }
   start().catch(()=>{if(!signal.aborted)setStatus('unavailable')})
   return ()=>{
     controller.abort()
     clearTimeout(deadline)
     player.current=null
     instance?.destroy()
     if(attached)hall.attachScreen(null)
   }
 },[movieId,hall,axios,attempt])
 useEffect(()=>{
   if(status!=='playing')return
   let visible=false
   const sync=()=>{
     const p=player.current
     if(!p)return
     if(document.hidden||!visible||pauseRef.current)p.pauseVideo()
     else p.playVideo()
   }
   const observer=new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>.15;sync()},{threshold:.15})
   if(stage.current)observer.observe(stage.current)
   document.addEventListener('visibilitychange',sync)
   return ()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync)}
 },[status,stage])
 if(!movieId)return null
 return <div className="screen-trailer-controls">
   {status==='playing'?<>
     <button aria-label={muted?'Unmute trailer':'Mute trailer'} onClick={()=>{
       if(muted)player.current?.unMute();else player.current?.mute()
       setMuted(!muted)
     }}>{muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>
     <button aria-label={paused?'Play trailer':'Pause trailer'} onClick={()=>{
       pauseRef.current=!paused
       if(paused)player.current?.playVideo();else player.current?.pauseVideo()
       setPaused(!paused)
     }}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>
   </>:status==='unavailable'?<>
     <button onClick={()=>setAttempt(n=>n+1)}>Retry trailer</button>
     {key&&<a href={'https://www.youtube.com/watch?v='+key} target="_blank" rel="noreferrer">Watch trailer <ExternalLink size={14}/></a>}
   </>:<span>Loading trailer…</span>}
 </div>
}
