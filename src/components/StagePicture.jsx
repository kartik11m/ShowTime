import {useLayoutEffect,useRef,useState} from 'react'
import {Pause,Play,Volume2,VolumeX} from 'lucide-react'

const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')

// Keep the movie inside the same page compositor as the camera tiles.
// The original video still supplies audio and the outgoing WebRTC stream.
export default function StagePicture({stage,local,expand}){
  const canvas=useRef(null)
  const source=useRef(null)
  const [info,setInfo]=useState({time:0,duration:0})
  useLayoutEffect(()=>{
    const video=stage.current.querySelector(':scope > video:not([hidden])')
    if(!video) return
    source.current=video
    const el=canvas.current
    const ctx=el.getContext('2d',{alpha:false})
    let frame,stopped=false
    const paint=()=>{
      if(stopped || video.readyState<2 || !video.videoWidth) return
      if(el.width!==video.videoWidth || el.height!==video.videoHeight){
        el.width=video.videoWidth
        el.height=video.videoHeight
      }
      ctx.drawImage(video,0,0)
      video.classList.add('stage-source')
    }
    const tick=()=>{
      if(stopped) return
      paint()
      frame=video.requestVideoFrameCallback?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
    }
    tick()
    const sync=()=>setInfo({time:video.currentTime,duration:Number.isFinite(video.duration)?video.duration:0,
      muted:video.muted,paused:video.paused,volume:video.volume})
    const events=['timeupdate','play','pause','volumechange','durationchange']
    if(local){
      sync()
      events.forEach(event=>video.addEventListener(event,sync))
      video.addEventListener('seeked',paint)
    }
    return ()=>{
      stopped=true
      if(video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame)
      else cancelAnimationFrame(frame)
      video.classList.remove('stage-source')
      events.forEach(event=>video.removeEventListener(event,sync))
      video.removeEventListener('seeked',paint)
    }
  },[stage,local])
  return <>
    <canvas className="stage-picture" ref={canvas} onDoubleClick={expand}/>
    {local && <div className="stage-playback">
      <button aria-label={info.paused?'Play':'Pause'} onClick={()=>{
        const video=source.current
        if(video.paused) video.play()
        else video.pause()
      }}>{info.paused?<Play size={18}/>:<Pause size={18}/>}</button>
      <span>{clock(info.time)} / {clock(info.duration)}</span>
      <input type="range" aria-label="Seek" min="0" max={info.duration} step="0.1"
        value={info.time} onChange={e=>{source.current.currentTime=Number(e.target.value)}}/>
      <button aria-label={info.muted?'Unmute':'Mute'} onClick={()=>{source.current.muted=!source.current.muted}}>
        {info.muted?<VolumeX size={18}/>:<Volume2 size={18}/>}
      </button>
      <input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={info.muted?0:info.volume??1}
        onChange={e=>{source.current.muted=false;source.current.volume=Number(e.target.value)}}/>
    </div>}
  </>
}
