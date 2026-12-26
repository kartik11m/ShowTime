// One connection per pair. Stable slots let the members change sources without renegotiating.
const servers=()=>import.meta.env.VITE_WATCH_ICE_SERVERS
  ?JSON.parse(import.meta.env.VITE_WATCH_ICE_SERVERS)
  :[{urls:'stun:stun.l.google.com:19302'}]

async function describe(pc,description){
  await pc.setLocalDescription(description)
  if(pc.iceGatheringState!=='complete') await new Promise(resolve=>{
    const timeout=setTimeout(finish,4500)
    function finish(){
      clearTimeout(timeout)
      pc.removeEventListener('icegatheringstatechange',check)
      resolve()
    }
    function check(){if(pc.iceGatheringState==='complete') finish()}
    pc.addEventListener('icegatheringstatechange',check)
    check()
  })
  return pc.localDescription
}

export function watchCall(api,path,update,fail){
  const session=crypto.randomUUID()
  const links=new Map()
  const sources=[null,null,null,null]
  let mode='',closed=false,joined=false,timer,last=Date.now(),peers=[],presenter,sending=false,dirty=false
  const send=extra=>api(path+'/media',{session,cam:!!sources[1],mic:!!sources[0],sharing:mode,
    signals:[...links.values()].flatMap(p=>p.signal && (!p.connected || Date.now()-p.connected<10000)?[p.signal]:[]),...extra})
  function changed(){
    if(closed) return
    if(sending){dirty=true;return}
    clearTimeout(timer)
    timer=setTimeout(pulse,60)
  }
  function publish(){
    if(!closed) update({presenter,peers:peers.map(p=>{
      const link=links.get(p.session)
      return {...p,camera:link?.camera,screen:link?.screen,state:link?.pc.connectionState}
    })})
  }
  function connect(peer){
    const pc=new RTCPeerConnection({iceServers:servers()})
    const initiator=session<peer.session
    const link={pc,camera:new MediaStream(),screen:new MediaStream(),slots:[]}
    links.set(peer.session,link)
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='connected') link.connected=Date.now()
      publish()
    }
    function bind(){
      link.slots=pc.getTransceivers()
      link.slots.forEach((s,i)=>{
        s.direction='sendrecv'
        const stream=i<2?link.camera:link.screen
        stream.addTrack(s.receiver.track)
        if(sources[i]) s.sender.replaceTrack(sources[i]).catch(()=>fail('Could not send a media track.'))
      })
      publish()
    }
    link.negotiate=async desc=>{
      if(link.busy || link.done) return
      link.busy=true
      try{
        if(initiator && !link.signal){
          for(const kind of ['audio','video','audio','video']) pc.addTransceiver(kind,{direction:'sendrecv'})
          bind()
          const local=await describe(pc,await pc.createOffer())
          link.signal={to:peer.session,type:'offer',sdp:local.sdp}
          changed()
        }else if(!initiator && desc?.type==='offer'){
          await pc.setRemoteDescription(desc)
          bind()
          const local=await describe(pc,await pc.createAnswer())
          link.signal={to:peer.session,type:'answer',sdp:local.sdp}
          changed()
          link.done=true
        }else if(initiator && desc?.type==='answer'){
          await pc.setRemoteDescription(desc)
          link.done=true
        }
      }catch{
        if(!closed && pc.signalingState!=='closed') fail('Connection failed. Rejoin the call to try again.')
      }finally{link.busy=false}
    }
    return link
  }
  async function pulse(){
    sending=true
    dirty=false
    try{
      const result=await send({join:!joined})
      if(closed) return
      if(result.closed || result.invalid) return fail('This session has closed.',true)
      last=Date.now()
      joined=true
      peers=result.peers
      presenter=result.presenter
      for(const [id,link] of links){
        if(!peers.some(p=>p.session===id)){
          link.pc.close()
          links.delete(id)
        }
      }
      for(const peer of peers){
        if(peer.session===session) continue
        const link=links.get(peer.session)||connect(peer)
        if(!link.done) void link.negotiate(peer.signal)
      }
      publish()
    }catch(err){
      if(closed) return
      if([401,404].includes(err.response?.status)||Date.now()-last>20000)
        return fail('Room closed or connection lost.',true)
    }
    sending=false
    if(!closed) timer=setTimeout(pulse,dirty?60:links.size?1200:2000)
  }
  pulse()
  return {
    set(index,track){
      sources[index]=track || null
      changed()
      links.forEach(link=>link.slots[index]?.sender.replaceTrack(sources[index]).catch(()=>fail('Track rejected. Rejoin the call.')))
    },
    share(value){mode=value;changed()},
    close(){
      closed=true
      clearTimeout(timer)
      links.forEach(link=>link.pc.close())
      links.clear()
      if(joined) send({exit:true}).catch(()=>{})
    }
  }
}
