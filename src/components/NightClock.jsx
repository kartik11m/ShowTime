import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'

function remaining(target,serverTime){
  return Math.max(0,Math.ceil((Date.parse(target)-serverTime)/1000))
}
const pad=n=>String(n).padStart(2,'0')

export default function NightClock({data,act,busy,onEnd}){
  const target=data.locked ? data.screening?.time : data.voteEnds
  const [duration,setDuration]=useState(60)
  const [left,setLeft]=useState(()=>target?remaining(target,data.serverTime):0)
  useEffect(()=>{
    if(!target) return
    const offset=data.serverTime-Date.now()
    function tick(){
      const n=remaining(target,Date.now()+offset)
      setLeft(n)
      if(!n && !data.locked) onEnd(target)
    }
    tick()
    const timer=setInterval(tick,500)
    return ()=>clearInterval(timer)
  },[target,data.serverTime,data.locked,onEnd])
  if(data.locked && (!target || !left)) return null
  const display=[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(pad).join(':')
  return <section className={'night-clock'+(left>0 && left<=10?' last-seconds':'')}>
    <Timer size={20}/>
    <strong>{data.locked?'Show starts in':target ? left?'Voting ends in':'Voting closed':'Voting open'}</strong>
    {target && left>0 && <time key={left}>{left>=86400?Math.floor(left/86400)+'d ':''}{display}</time>}
    {!data.locked && data.host && <div>
      {!target ? <>
        <select aria-label="Voting duration" value={duration} onChange={e=>setDuration(Number(e.target.value))}>
          <option value={30}>30 seconds</option><option value={60}>1 minute</option>
          <option value={180}>3 minutes</option><option value={300}>5 minutes</option>
        </select>
        <button disabled={busy} onClick={()=>act('timer',duration)}>Start timer</button>
      </> : <>
        {left>0 && <button disabled={busy} onClick={()=>act('timer',0)}>End now</button>}
        <button disabled={busy} onClick={()=>act('timer',null)}>{left?'Cancel timer':'Resume voting'}</button>
      </>}
    </div>}
  </section>
}
