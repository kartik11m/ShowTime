// Stable media slots keep source changes independent of connection negotiation.
const servers=()=>import.meta.env.VITE_WATCH_ICE_SERVERS
  ?JSON.parse(import.meta.env.VITE_WATCH_ICE_SERVERS)
  :[{urls:'stun:stun.l.google.com:19302'}]

async function describe(pc,description){
  await pc.setLocalDescription(description)
  if(pc.iceGatheringState!=='complete') await new Promise(resolve=>{
    const timeout=setTimeout(finish,5000)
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

async function tune(sender,index){
  try{
    const parameters=sender.getParameters()
    if(!parameters.encodings?.length)return
    const encoding=parameters.encodings[0]
    encoding.maxBitrate=[64000,1000000,192000,5000000][index]
    if(index===3)parameters.degradationPreference='maintain-resolution'
    await sender.setParameters(parameters)
  }catch{/* Browser may not support these hints. */}
}

export function watchCall(api,path,update,fail){
  const session=crypto.randomUUID()
  const links=new Map()
  const sources=[null,null,null,null]
  let mode='',closed=false,joined=false,timer,peers=[],presenter,sending=false,dirty=false
  const send=extra=>api(path+'/media',{session,cam:!!sources[1],mic:!!sources[0],sharing:mode,
    signals:[...links.values()].flatMap(p=>p.signal?[p.signal]:[]),...extra})
  function changed(){
    if(closed)return
    if(sending){dirty=true;return}
    clearTimeout(timer)
    timer=setTimeout(pulse,60)
  }
  function publish(){
    if(!closed)update({presenter,peers:peers.map(p=>{
      const link=links.get(p.session)
      return {...p,camera:link?.camera,screen:link?.screen,state:link?.pc.connectionState}
    })})
  }
  function dispose(link){
    link.pc.onconnectionstatechange=null
    link.pc.close()
  }
  function connect(peer){
    const previous=links.get(peer.session)
    if(previous)dispose(previous)
    const pc=new RTCPeerConnection({iceServers:servers()})
    const initiator=session<peer.session
    const link={pc,camera:new MediaStream(),screen:new MediaStream(),slots:[],
      round:initiator?crypto.randomUUID():null,missing:0,created:Date.now()}
    links.set(peer.session,link)
    const current=()=>!closed&&links.get(peer.session)===link
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='connected'){link.unhealthy=0;link.connected=true}
      else if(['failed','disconnected'].includes(pc.connectionState))link.unhealthy ||=Date.now()
      else link.unhealthy=0
      publish()
    }
    function bind(){
      link.slots=pc.getTransceivers()
      link.slots.forEach((s,i)=>{
        s.direction='sendrecv'
        const stream=i<2?link.camera:link.screen
        if(!stream.getTracks().includes(s.receiver.track))stream.addTrack(s.receiver.track)
        if(sources[i])s.sender.replaceTrack(sources[i]).catch(()=>{})
        void tune(s.sender,i)
      })
      publish()
    }
    link.negotiate=async desc=>{
      if(link.busy||!current())return
      if(initiator&&desc?.type==='reset'&&desc.round===link.round){
        connect(peer);changed();return
      }
      if(!initiator&&desc?.type==='offer'&&link.round&&desc.round!==link.round){
        const replacement=connect(peer)
        void replacement.negotiate(desc)
        return
      }
      if(link.done)return
      link.busy=true
      try{
        if(initiator&&!link.signal){
          for(const kind of ['audio','video','audio','video'])pc.addTransceiver(kind,{direction:'sendrecv'})
          bind()
          const local=await describe(pc,await pc.createOffer())
          if(!current())return
          link.signal={to:peer.session,type:'offer',sdp:local.sdp,round:link.round}
          changed()
        }else if(!initiator&&desc?.type==='offer'){
          link.round=desc.round
          await pc.setRemoteDescription({type:'offer',sdp:desc.sdp})
          bind()
          const local=await describe(pc,await pc.createAnswer())
          if(!current())return
          link.signal={to:peer.session,type:'answer',sdp:local.sdp,round:link.round}
          link.done=true
          changed()
        }else if(initiator&&desc?.type==='answer'&&desc.round===link.round){
          await pc.setRemoteDescription({type:'answer',sdp:desc.sdp})
          link.done=true
        }
      }catch{
        if(current())link.unhealthy ||=Date.now()
      }finally{link.busy=false}
    }
    link.recover=()=>{
      if(initiator){connect(peer);changed()}
      else if(link.round){
        link.unhealthy=0
        link.connected=true
        link.signal={to:peer.session,type:'reset',sdp:'',round:link.round}
        link.done=true
        changed()
      }
    }
    return link
  }
  async function pulse(){
    if(closed||sending)return
    sending=true
    dirty=false
    try{
      const result=await send({join:!joined})
      if(closed)return
      if(result.closed||result.invalid){fail('This call session has closed.',true);return}
      joined=true
      peers=result.peers
      presenter=result.presenter
      const now=Date.now()
      for(const [id,link] of links){
        if(!peers.some(p=>p.session===id)){
          link.missing ||=now
          if(now-link.missing>12000){dispose(link);links.delete(id)}
        }else link.missing=0
      }
      for(const peer of peers){
        if(peer.session===session)continue
        const link=links.get(peer.session)||connect(peer)
        if(link.unhealthy&&now-link.unhealthy>6000){link.recover();continue}
        if(!link.connected&&now-link.created>30000){link.recover();continue}
        void link.negotiate(peer.signal)
      }
      publish()
    }catch(err){
      if(closed)return
      if([401,404].includes(err.response?.status)){fail('Room access has ended.',true);return}
      // Temporary network failures leave the call running and retry automatically.
    }finally{
      sending=false
      if(!closed)timer=setTimeout(pulse,dirty?60:1200)
    }
  }
  pulse()
  return {
    set(index,track){
      sources[index]=track||null
      if(track&&index===3)track.contentHint='motion'
      changed()
      links.forEach(link=>link.slots[index]?.sender.replaceTrack(sources[index]).then(()=>{
        void tune(link.slots[index].sender,index)
      }).catch(()=>fail('Could not send a media track.')))
    },
    share(value){mode=value;changed()},
    close(){
      closed=true
      clearTimeout(timer)
      links.forEach(dispose)
      links.clear()
      if(joined)send({exit:true}).catch(()=>{})
    }
  }
}
