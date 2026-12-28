import {useEffect,useRef,useState} from 'react'
import {Video,VideoOff,Mic,MicOff,MonitorUp,FileVideo,Link,Maximize,PhoneOff,Play} from 'lucide-react'
import {watchCall} from '../lib/watchCall'
import {screenOverlay} from '../lib/screenOverlay'
import FloatingCamera from './FloatingCamera'
import CameraOverlay from './CameraOverlay'
import RoomGames from './RoomGames'
import SharedCinema from './SharedCinema'
import StagePicture from './StagePicture'
import './watchStage.css'

function Feed({stream,muted=false}){
  const ref=useRef()
  const [blocked,setBlocked]=useState(false)
  useEffect(()=>{
    const video=ref.current
    if(!stream) return
    let active=true
    setBlocked(false)
    video.srcObject=stream
    const play=()=>video.play().catch(err=>{if(active&&err.name==='NotAllowedError')setBlocked(true)})
    play()
    stream.addEventListener('addtrack',play)
    return ()=>{active=false;stream.removeEventListener('addtrack',play);video.srcObject=null}
  },[stream,muted])
  return <>
    <video ref={ref} muted={muted} autoPlay playsInline/>
    {blocked && <button className="watch-listen" onClick={()=>ref.current.play().then(()=>setBlocked(false))}>Play audio</button>}
  </>
}

function stop(stream){stream?.getTracks().forEach(t=>t.stop())}

export default function WatchStage({api,path,data,refresh,party,act,onGame}){
  const [joined,join]=useState(false)
  const [error,report]=useState('')
  const [media,setMedia]=useState({peers:[]})
  const [cam,setCam]=useState(null)
  const [mic,setMic]=useState(false)
  const [share,setShare]=useState(null)
  const [overlay,setOverlay]=useState(true)
  const [corner,setCorner]=useState('bottom right')
  const [screenPreview,setScreenPreview]=useState(null)
  const [url,setUrl]=useState('')
  const [link,showLink]=useState(false)
  const [loading,wait]=useState(false)
  const file=useRef()
  const stage=useRef()
  const [fullscreen,setFullscreen]=useState(false)
  const [idle,setIdle]=useState(false)
  useEffect(()=>{
    if(!fullscreen) return
    let timer
    function reveal(){
      clearTimeout(timer)
      setIdle(false)
      timer=setTimeout(()=>setIdle(true),3000)
    }
    reveal()
    const events=['pointermove','pointerdown','pointerup','keydown','wheel','input']
    events.forEach(event=>document.addEventListener(event,reveal,true))
    return ()=>{
      clearTimeout(timer)
      events.forEach(event=>document.removeEventListener(event,reveal,true))
    }
  },[fullscreen])
  useEffect(()=>{
    const sync=()=>setFullscreen(document.fullscreenElement===stage.current)
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  async function expand(){
    try{
      if(document.fullscreenElement) await document.exitFullscreen()
      else await stage.current.requestFullscreen()
    }catch{report('Fullscreen is unavailable in this browser.')}
  }
  const player=useRef()
  const active=useRef({})
  const call=useRef()
  useEffect(()=>{
    if(share?.mode!=='screen')return
    const session=call.current
    const screen=share.stream.getVideoTracks()[0]
    if(!session||!screen)return
    let composite
    if(overlay&&cam){
      try{composite=screenOverlay(screen,cam,corner)}catch{report('Camera overlay unavailable. Sharing your screen normally.')}
    }
    session.set(3,composite?.track||screen)
    session.share(composite?'screen-cam':'screen')
    setScreenPreview(composite?.stream||null)
    return ()=>{composite?.stop();setScreenPreview(null)}
  },[share,cam,overlay,corner])
  const callbacks=useRef({api,refresh})
  useEffect(()=>{callbacks.current={api,refresh}},[api,refresh])
  const self=data.members.find(m=>m.me)
  const remote=joined && media.peers.find(p=>p.member===media.presenter && p.member!==self.key)
  const name=key=>data.members.find(m=>m.key===key)?.name || 'Guest'
  useEffect(()=>{
    if(!joined) return
    const resources=active.current
    const video=player.current
    const session=watchCall((...args)=>callbacks.current.api(...args),path,setMedia,(msg,closed)=>{
      report(msg)
      if(closed){join(false);callbacks.current.refresh()}
    })
    call.current=session
    const exit=()=>join(false)
    window.addEventListener('pagehide',exit)
    return ()=>{
      window.removeEventListener('pagehide',exit)
      session.close()
      call.current=null
      stop(resources.cam)
      stop(resources.mic)
      stop(resources.stream)
      if(resources.blob) URL.revokeObjectURL(resources.blob)
      if(video){video.pause();video.removeAttribute('src');video.load()}
      active.current={}
    }
  },[joined,path])
  function start(){
    if(!window.isSecureContext || !window.RTCPeerConnection) return report('Open this room over HTTPS in a WebRTC browser.')
    report('');setCam(null);setMic(false);setShare(null);setMedia({peers:[]});wait(false);join(true)
  }
  async function device(type){
    const session=call.current
    const state=active.current
    const camera=type==='cam'
    const slot=camera?1:0
    function clear(){
      if(session!==call.current) return
      stop(state[type])
      state[type]=null
      session.set(slot,null)
      if(camera) setCam(null)
      else setMic(false)
    }
    if(state[type]) return clear()
    report('')
    wait(true)
    try{
      const stream=await navigator.mediaDevices.getUserMedia(camera?{video:{width:480,height:360}}:{audio:{echoCancellation:true}})
      if(session!==call.current) return stop(stream)
      state[type]=stream
      const track=stream.getTracks()[0]
      track.onended=clear
      session.set(slot,track)
      if(camera) setCam(stream)
      else setMic(true)
    }catch{report('Check browser permission for your '+(camera?'camera.':'microphone.'))}
    finally{wait(false)}
  }
  function end(){
    const state=active.current
    stop(state.stream)
    state.stream=null
    call.current?.set(2,null)
    call.current?.set(3,null)
    call.current?.share('')
    if(state.blob) URL.revokeObjectURL(state.blob)
    state.blob=null
    const video=player.current
    if(video){video.pause();video.removeAttribute('src');video.load()}
    setShare(null)
    wait(false)
  }
  function broadcast(mode,stream){
    if(!stream.getVideoTracks().length){stop(stream);end();return report('No video track available. Try sharing the tab.')}
    active.current.stream=stream
    const track=stream.getVideoTracks()[0]
    track.onended=()=>{if(active.current.stream===stream) end()}
    call.current.set(2,stream.getAudioTracks()[0])
    call.current.set(3,track)
    call.current.share(mode)
    setShare({mode,stream})
    showLink(false)
  }
  async function present(mode,source){
    const session=call.current
    report('')
    wait(true)
    try{
      if(mode==='screen'){
        const stream=await navigator.mediaDevices.getDisplayMedia({
          video:{width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,max:30}},
          audio:true
        })
        if(session!==call.current) return stop(stream)
        broadcast(mode,stream)
        if(!stream.getAudioTracks().length)report('Screen sharing has no audio. For movie sound, share a browser tab and enable “Share tab audio” in the picker.')
      }else{
        const video=player.current
        if(!video.captureStream && !video.mozCaptureStream) throw Error()
        if(mode==='file') active.current.blob=URL.createObjectURL(source)
        else if(new URL(source).protocol!=='https:') throw Error()
        video.src=mode==='file'?active.current.blob:source
        await video.play()
        if(session!==call.current) return
        broadcast(mode,video.captureStream?.() || video.mozCaptureStream())
      }
    }catch(e){
      if(session===call.current){
        end()
        report(e.name==='NotAllowedError'?'Sharing was not allowed.':mode==='screen'?'Screen sharing needs a supported desktop browser.':'Use a playable file or a direct HTTPS video with cross-origin access. For other links, share a tab.')
      }
    }finally{if(session===call.current) wait(false)}
  }
  useEffect(()=>{
    if(remote && share){
      end()
      report('Someone else is presenting. Try again when the stage is free.')
    }
  },[remote,share])
  const reactions=<div className="watch-reactions">
    {['🍿','😂','❤️','🔥','😮','👍'].map(emoji=><button key={emoji} aria-label={'Send '+emoji}
      onClick={()=>api(path+'/party',{emoji}).catch(()=>report('Could not send reaction.'))}>{emoji}</button>)}
  </div>
  const controls=<>
    <button disabled={loading} aria-pressed={!!cam} onClick={()=>device('cam')}>{cam?<Video size={17}/>:<VideoOff size={17}/>}Camera</button>
    <button disabled={loading} aria-pressed={mic} onClick={()=>device('mic')}>{mic?<Mic size={17}/>:<MicOff size={17}/>}Mic</button>
  </>
  const people=preview=><div className="watch-people">
    {media.peers.map(peer=>{
      const mine=peer.member===self.key
      const visible=mine?!!cam:peer.cam
      return <div key={peer.session} className={visible?'visible-cam':''}>
        {(!preview||visible)&&<Feed stream={mine?cam:peer.camera} muted={preview||mine}/>}
        {!visible && <b>{name(peer.member).slice(0,1)}</b>}
        <span>{mine?'You':name(peer.member)} {(mine?mic:peer.mic)?' · mic on':''}</span>
        {!mine && peer.state!=='connected' && <small>{peer.state==='failed'?'Rejoin call':'Connecting…'}</small>}
      </div>
    })}
  </div>
  return <>
  <RoomGames {...{api,path,data,party,onGame}} cameras={joined&&<>
    {cam&&<CameraOverlay stream={cam}/>}
    {data.members.filter(m=>!m.me).map((member,index)=>{
      const peer=media.peers.find(p=>p.member===member.key)
      return peer?.cam&&peer.camera&&<CameraOverlay key={member.key} stream={peer.camera}
        name={member.name} slot={index+1}/>
    })}
  </>}>{gameFull=>(
    <div className="rg-call">
      {joined?<>
        {!gameFull&&people(true)}
        <div className="watch-tools">
          {controls}
          <button onClick={()=>join(false)}><PhoneOff size={17}/>Disconnect</button>
        </div>
      </>:<div className="rg-row">
        <button onClick={start}><Video size={17}/> Join call</button>
        <small>See friends while playing · Camera and mic start off</small>
      </div>}
      {error&&<p role="alert">{error}</p>}
    </div>
  )}</RoomGames>
  <SharedCinema {...{data,act,stage}} presenting={joined&&(remote?.session||share?.mode)}/>
  <section className="watch-deck">
    <div className="watch-screen" ref={stage} data-idle={fullscreen && idle}>
      <video ref={player} crossOrigin="anonymous" playsInline controls={!fullscreen} controlsList="nofullscreen"
        onDoubleClick={e=>{e.preventDefault();expand()}}
        hidden={!joined || !share || share.mode==='screen'} onEnded={end}/>
      {joined && (remote || share?.mode==='screen') && <Feed stream={remote?.screen || screenPreview || share?.stream} muted={!remote}/>}
      {fullscreen && joined && (remote || share) && <StagePicture
        stage={stage} local={!remote && share?.mode!=='screen'} expand={expand}
        key={remote?.session || share?.mode}/>}
      {(!joined || (!remote && !share)) && <div className="watch-empty">
        <span>PRIVATE SCREENING</span>
        <h2>{joined?'The stage is yours':'Grab a seat'}</h2>
        <p>{joined?'Share a tab with sound, play a file or paste a direct video link.':'Join the live call with your camera and mic off.'}</p>
        {!joined && <button onClick={start}><Play size={18}/> Join live</button>}
      </div>}
      {remote && <small>{name(remote.member)} is presenting</small>}
      <div className="watch-bursts" aria-hidden="true">
        {party?.events?.filter(e=>party.latest-e.at<3000).map(e=>
          <span key={e._id || e.at} style={{left:(8+e.at%68)+'%'}}>{e.emoji}<small>{e.name}</small></span>)}
      </div>
      {joined && cam && !screenPreview && <CameraOverlay stream={cam}/>}
      {joined && data.members.filter(m=>!m.me).map((member,index)=>{
        const peer=media.peers.find(p=>p.member===member.key)
        return peer?.cam && peer.camera && peer.sharing!=='screen-cam' && <CameraOverlay key={member.key} stream={peer.camera}
          name={member.name} slot={index+1} hidden={!fullscreen}/>
      })}
      {fullscreen && reactions}
      {joined && fullscreen && <button className="watch-mic-toggle" disabled={loading}
        aria-label={mic?'Mute microphone':'Unmute microphone'} aria-pressed={mic}
        onClick={()=>device('mic')}>{mic?<Mic size={17}/>:<MicOff size={17}/>}</button>}
      {joined && fullscreen && <button className="watch-cam-toggle" disabled={loading}
        aria-label={cam?'Turn off camera':'Turn on camera'} aria-pressed={!!cam}
        onClick={()=>device('cam')}>{cam?<Video size={17}/>:<VideoOff size={17}/>}</button>}
      {joined && (remote||share||fullscreen) && <button className="watch-expand" aria-label={fullscreen?'Exit fullscreen':'Fullscreen'} onClick={expand}><Maximize size={17}/></button>}
    </div>
    {!fullscreen && reactions}
    {joined && <>
      {people(false)}
      <div className="watch-tools">
        {controls}
        {share?.mode==='screen'&&<>
          <FloatingCamera people={[
            ...(cam?[{id:self.key,name:'You',stream:cam,mine:true}]:[]),
            ...media.peers.filter(p=>p.member!==self.key&&p.cam&&p.camera).map(p=>({
              id:p.member,name:name(p.member),stream:p.camera
            }))
          ]}/>
          <button aria-pressed={overlay} onClick={()=>setOverlay(!overlay)}>Camera overlay {overlay?'on':'off'}</button>
          {overlay&&<select aria-label="Camera overlay position" value={corner} onChange={e=>setCorner(e.target.value)}>
            {['bottom right','bottom left','top right','top left'].map(c=><option key={c}>{c}</option>)}
          </select>}
          {!cam&&<small>Turn on Camera to show your face on the shared screen.</small>}
          {cam&&<small>Friends see your overlay in the shared stream. Float cameras to see friends above other apps.</small>}
        </>}
        {!remote && (share?<button onClick={end}>Stop sharing</button>:<>
          <button disabled={loading} onClick={()=>present('screen')}><MonitorUp size={17}/>Screen</button>
          <button disabled={loading} onClick={()=>file.current.click()}><FileVideo size={17}/>Video file</button>
          <input ref={file} type="file" accept="video/*" style={{display:'none'}} onChange={e=>{
            const selected=e.target.files[0]
            if(selected) present('file',selected)
            e.target.value=''
          }}/>
          <button disabled={loading} onClick={()=>showLink(!link)}><Link size={17}/>Link</button>
        </>)}
        <button onClick={()=>join(false)}><PhoneOff size={17}/>Disconnect</button>
      </div>
      {link && !share && !remote && <form onSubmit={e=>{e.preventDefault();present('link',url)}}>
        <label>Direct HTTPS video URL · For YouTube or other webpages, share the browser tab instead.
          <input type="url" placeholder="https://…/movie.mp4" required value={url} onChange={e=>setUrl(e.target.value)}/></label>
        <button disabled={loading}>Play for everyone</button>
      </form>}
      <p className="watch-hint">Files stream from your device. Keep this tab open. For screen audio, enable tab audio in the browser’s sharing picker. Friends may need to press Play audio.</p>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>
  </>
}
