import { useEffect, useRef, useState } from 'react'
import { useAppContext } from '../context/AppContext'

// Share the iframe API with Watch Party without replacing its global ready callback.
export function loadPlayer(signal){
  if(window.YT?.Player) return Promise.resolve(window.YT.Player)
  let script=document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
  if(!script){
    script=document.createElement('script')
    script.src='https://www.youtube.com/iframe_api'
    script.onerror=()=>script.remove()
    document.head.append(script)
  }
  return new Promise((resolve,reject)=>{
    const deadline=Date.now()+9000
    function check(){
      if(signal.aborted || Date.now()>deadline || !script.isConnected) return reject()
      if(window.YT?.Player) return resolve(window.YT.Player)
      setTimeout(check,80)
    }
    check()
  })
}

export function useHeroTrailer(id,blocked,start=8){
  const {axios}=useAppContext()
  const stage=useRef(null)
  const mount=useRef(null)
  const player=useRef(null)
  const [visible,setVisible]=useState(false)
  const [playing,setPlaying]=useState(null)
  const [muted,setMuted]=useState(true)
  const silent=useRef(true)
  useEffect(()=>{
    let inView=false
    const update=()=>setVisible(inView && !document.hidden)
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.intersectionRatio>=.25
      update()
    },{threshold:.25})
    observer.observe(stage.current)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',update)
    }
  },[])
  const active=visible && !blocked
  useEffect(()=>{
    if(!active) return
    const controller=new AbortController()
    const {signal}=controller
    const container=mount.current
    let instance
    async function startPlayer(){
      const {data}=await axios.get('/api/show/'+id+'/trailer',{signal,timeout:10000})
      if(!data.key || signal.aborted) return
      const Player=await loadPlayer(signal)
      if(signal.aborted) return
      const target=document.createElement('div')
      container.replaceChildren(target)
      instance=new Player(target,{
        host:'https://www.youtube-nocookie.com',
        videoId:data.key,
        playerVars:{controls:0,mute:1,playsinline:1,disablekb:1,rel:0,start,origin:location.origin},
        events:{
          onReady:({target})=>{
            if(signal.aborted) return
            player.current=target
            target.mute()
            target.playVideo()
          },
          onStateChange:({data,target})=>{
            if(signal.aborted) return
            if(data===window.YT.PlayerState.PLAYING){
              if(!silent.current) target.unMute()
              setPlaying(id)
            } else if(data===window.YT.PlayerState.ENDED || data===window.YT.PlayerState.PAUSED){
              setPlaying(null)
            }
          },
          onError:()=>{if(!signal.aborted) setPlaying(null)}
        }
      })
    }
    startPlayer().catch(()=>{if(!signal.aborted) setPlaying(null)})
    return ()=>{
      controller.abort()
      player.current=null
      instance?.destroy()
      container.replaceChildren()
      setPlaying(null)
    }
  },[active,axios,id,start])
  function toggleSound(){
    if(!player.current) return
    if(silent.current) player.current.unMute()
    else player.current.mute()
    silent.current=!silent.current
    setMuted(silent.current)
  }
  const position=()=>Math.floor(player.current?.getCurrentTime?.() || 8)
  return {stage,mount,visible,ready:active && playing===id,muted,toggleSound,position}
}
