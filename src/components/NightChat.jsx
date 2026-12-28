import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MessageCircle, Send, SmilePlus, X } from 'lucide-react'
import {createPortal} from 'react-dom'

const emojiList=['👍','❤️','😂','🍿','🔥','😮']

export default function NightChat({api,path,data,refresh,onParty}){
  const me=data.members.find(m=>m.me)
  const [messages,setMessages]=useState([])
  const [status,setStatus]=useState('Connecting')
  const [draft,setDraft]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [picker,setPicker]=useState(null)
  const [opened,setOpened]=useState(false)
  const [stage,setStage]=useState(null)
  useEffect(()=>{
    function sync(){
      const el=document.fullscreenElement
      setStage(el?.matches('.watch-screen')?el:null)
      setOpened(false)
    }
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  const [unread,setUnread]=useState(0)
  const list=useRef(null)
  const stick=useRef(true)
  const previous=useRef(undefined)
  const latest=useRef(data.revision)
  const trigger=useRef(null)
  const panel=useRef(null)
  useEffect(()=>{latest.current=data.revision},[data.revision])

  useEffect(()=>{
    const controller=new AbortController()
    let cursor='',retry
    async function listen(){
      try {
        const result=await api(path+'/live?after='+encodeURIComponent(cursor),undefined,controller.signal)
        if(controller.signal.aborted) return
        if(result.revision>latest.current) refresh()
        if(result.cursor!==cursor) setMessages(result.messages)
        onParty(prev=>prev?.sequence>result.sequence?prev:{
          ...result.party,game:result.game,sequence:result.sequence,latest:result.serverTime,offset:result.serverTime-Date.now()})
        cursor=result.cursor
        setStatus('Live')
        retry=setTimeout(listen,90)
      } catch(e){
        if(controller.signal.aborted) return
        if([401,404].includes(e.response?.status)){
          setMessages([])
          refresh()
          return
        }
        setStatus('Reconnecting')
        retry=setTimeout(listen,2200)
      }
    }
    listen()
    return ()=>{controller.abort();clearTimeout(retry)}
  },[api,path,refresh,onParty])

  useLayoutEffect(()=>{
    const el=list.current
    const last=messages.at(-1)
    if(!last){
      if(status==='Live') previous.current=null
      return
    }
    const fresh=previous.current!==undefined && last._id!==previous.current
    previous.current=last._id
    if(stick.current && el.clientHeight){
      el.scrollTop=el.scrollHeight
      setUnread(0)
    }else if(fresh && last.author!==me.key) setUnread(n=>n+1)
  },[messages,opened,me.key,status,stage])

  useEffect(()=>{
    if(!opened) return
    const el=panel.current
    const old=trigger.current
    el.focus()
    const originalOverflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    function close(e){if(e.key==='Escape') setOpened(false)}
    document.addEventListener('keydown',close)
    const wide=matchMedia('(min-width:961px)')
    const dismiss=()=>{if(wide.matches && !stage) setOpened(false)}
    wide.addEventListener('change',dismiss)
    return ()=>{
      document.body.style.overflow=originalOverflow
      wide.removeEventListener('change',dismiss)
      document.removeEventListener('keydown',close)
      old?.focus()
    }
  },[opened,stage])

  async function post(payload){
    if(busy) return
    setBusy(true)
    setError('')
    try{
      if(payload.body) stick.current=true
      await api(path+'/chat',payload)
      if(payload.body) setDraft(current=>current.trim()===payload.body?'':current)
      setPicker(null)
    }catch(e){setError(e.response?.data?.message || 'Could not send. Try again.')}
    finally{setBusy(false)}
  }
  const react=(m,emoji)=>post({messageId:m._id,emoji:m.reactions?.[me.key]===emoji?null:emoji})

  const chat=<>
    <button ref={trigger} className="chat-launch" aria-expanded={opened} onClick={()=>setOpened(v=>!v)}>
      <MessageCircle size={18}/>Chat {unread>0 && <b>{unread}</b>}
    </button>
    {opened && !stage && <button className="chat-shade" aria-label="Dismiss chat" onClick={()=>setOpened(false)}/>}
    <aside role={opened?'dialog':undefined} aria-modal={(opened && !stage) || undefined} ref={panel} tabIndex={-1} className={'night-chat'+(opened?' open-chat':'')} aria-label="Room chat">
      <header><strong><MessageCircle size={18}/>Room chat</strong>
        <span data-live={status==='Live'}>{status}</span>
        <button className="chat-close" aria-label="Close chat" onClick={()=>setOpened(false)}><X size={20}/></button>
      </header>
      <div ref={list} className="chat-log" role="log" aria-label="Messages" onScroll={e=>{
        const el=e.currentTarget
        stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<38
        if(stick.current) setUnread(0)
      }}>
        {!messages.length && <p>Start the conversation. Only room members can read these messages.</p>}
        {messages.map(m=>{
          const mine=m.author===me.key
          const reactions=Object.values(m.reactions || {})
          return <article key={m._id} className={mine?'chat-own':''}>
            <div className="chat-author">{mine?'You':m.name}<time dateTime={m.sent}>
              {new Date(m.sent).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</time></div>
            <div className="chat-bubble"><span>{m.body}</span>
              <button aria-label={'React to message from '+m.name} aria-expanded={picker===m._id}
                onClick={()=>setPicker(picker===m._id?null:m._id)}><SmilePlus size={17}/></button>
            </div>
            {picker===m._id && <div className="reaction-options">{emojiList.map(emoji=>
              <button key={emoji} aria-label={'React '+emoji} disabled={busy}
                aria-pressed={m.reactions?.[me.key]===emoji} onClick={()=>react(m,emoji)}>{emoji}</button>)}</div>}
            {reactions.length>0 && <div className="reaction-counts">{[...new Set(reactions)].map(emoji=>{
              const count=reactions.filter(r=>r===emoji).length
              return <button key={emoji+count} disabled={busy} aria-pressed={m.reactions?.[me.key]===emoji}
                onClick={()=>react(m,emoji)}>{emoji} {count}</button>
            })}</div>}
          </article>
        })}
      </div>
      {unread>0 && <button className="chat-new" onClick={()=>{
        list.current.scrollTop=list.current.scrollHeight
        stick.current=true
        setUnread(0)
      }}>Jump to latest ↓</button>}
      {error && <p role="alert">{error}</p>}
      <form onSubmit={e=>{e.preventDefault();if(draft.trim()) post({body:draft.trim()})}}>
        <input maxLength={500} aria-label="Message" value={draft} placeholder="Message the group" onChange={e=>setDraft(e.target.value)}/>
        <button className="chat-send" aria-label="Send message" disabled={busy || !draft.trim()}><Send size={17}/></button>
      </form>
      <small>Last 80 messages · {draft.length}/500</small>
    </aside>
  </>
  return stage?createPortal(chat,stage):chat
}
