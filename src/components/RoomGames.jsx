import {useEffect,useRef,useState} from 'react'
import {Gamepad2, ChevronDown, Trophy, Timer, Undo2, Trash2, Maximize, Minimize} from 'lucide-react'
import './roomGames.css'
import ClassicBoard from './ClassicBoard'
import {predictClassic} from '../lib/predictClassic'

const classics=[
 ['hands','✌️','Rock Paper Scissors','Lock in your pick'],
 ['grid','❌','Tic-Tac-Toe','Line up three'],
 ['boxes','🔲','Dots and Boxes','Claim the most boxes'],
 ['four','🟡','Four in a Row','Drop a disc'],
 ['take','⭐','Take 21','Grab the last star']
]

const modes=[
 ['trivia','🎬','Movie trivia','Pick the right answer'],
 ['emoji','🍿','Emoji cinema','Decode the title'],
 ['draw','🎨','Sketch relay','Draw & guess'],
 ['year','⏳','First release','Pick the older film'],
 ['shuffle','🔀','Title scramble','Untangle the letters']
]
const inks=['#fff','#ff639b','#ffd16c','#64ffcb','#9daaff']

function Board({game,artist,send}){
 const [color,setColor]=useState(0)
 const [line,setLine]=useState(null)
 const [local,setLocal]=useState([])
 function enqueue(action,value){
   const token=Symbol()
   if(action==='stroke')setLocal(p=>[...p,{token,...value}])
   Promise.resolve(send(action,value)).finally(()=>{
     if(action==='stroke')setLocal(p=>p.filter(s=>s.token!==token))
   })
 }
 function point(e){
   const box=e.currentTarget.getBoundingClientRect()
   return [Math.round(800*Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))),
     Math.round(400*Math.max(0,Math.min(1,(e.clientY-box.top)/box.height)))]
 }
 return <>
   <svg className="rg-board" viewBox="0 0 800 400" style={{touchAction:artist?'none':'auto'}}
    onPointerDown={e=>{
      if(!artist||!e.isPrimary) return
      e.currentTarget.setPointerCapture(e.pointerId)
      setLine({color,path:[...point(e),...point(e)]})
    }}
    onPointerMove={e=>{
      if(!line||!e.isPrimary||line.path.length>=800) return
      setLine({...line,path:[...line.path,...point(e)]})
    }}
    onPointerCancel={()=>setLine(null)}
    onPointerUp={e=>{
      if(!line||!e.isPrimary) return
      enqueue('stroke',line)
      setLine(null)
    }}>
    {[...game.strokes,...local,...(line?[line]:[])].map(({color,path},i)=>
     <polyline key={i} points={path.join(' ')} fill="none" stroke={inks[color]} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>)}
   </svg>
   {artist&&<div className="rg-row">
     {inks.map((ink,i)=><button key={ink} aria-label={['White','Pink','Gold','Mint','Blue'][i]} aria-pressed={color===i}
       style={{background:ink,width:26,height:26,borderRadius:'50%',outline:color===i?'2px solid white':'none',outlineOffset:2}} onClick={()=>setColor(i)}/>)}
     <button aria-label="Undo stroke" onClick={()=>enqueue('undo')}><Undo2 size={17}/></button>
     <button aria-label="Clear board" onClick={()=>enqueue('clear')}><Trash2 size={17}/></button>
   </div>}
 </>
}

function Round({game,me,data,send,offset}){
 const [guess,setGuess]=useState('')
 const [time,setTime]=useState(Date.now)
 useEffect(()=>{
   if(game.done||game.players) return
   const timer=setInterval(()=>setTime(Date.now()),250)
   return ()=>clearInterval(timer)
 },[game.done,game.players])
 const seconds=game.players?Infinity:Math.max(0,Math.ceil((game.deadline-time-offset)/1000))
 if(game.players) return <ClassicBoard {...{game,me,data,send,seconds}} title={classics.find(m=>m[0]===game.mode)[2]}/>
 const artist=game.artist===me
 const drawer=data.members.find(m=>m.key===game.artist)
 const locked=game.earned>0||game.tries>=(game.options?1:20)
 return <div className="rg-round">
   <div className="rg-row"><strong>ROUND {game.number} · {modes.find(m=>m[0]===game.mode)[2]} · {game.level||'Easy'}</strong>
     {!game.done&&<span className="rg-row"><Timer size={15}/>{seconds}s</span>}
     {data.host&&!game.done&&<button onClick={()=>send('reveal')}>Reveal</button>}
   </div>
   {!game.done&&<div className="rg-clock"><div style={{width:Math.min(100,seconds/(game.artist?75:30)*100)+'%'}}/></div>}
   <h3 className={'rg-'+game.mode}>{game.artist&&!game.done?(artist?'Draw · '+game.answer:(drawer?.name||'A friend')+' is drawing…'):game.question}</h3>
   {game.artist&&<Board game={game} artist={artist&&!game.done} send={send}/>}
   {game.done?<div className="rg-result" role="status">
      <b>{game.earned?'🎉 +'+game.earned+' points':'Time to reveal'}</b>
      <h3>{game.answer}</h3>{game.fact}
    </div>:!seconds?<p>Revealing…</p>:artist?<p>+50 points for each friend who guesses correctly</p>:
    locked?<p role="status">{game.earned?'✨ Correct! +'+game.earned:'No more guesses'} · Waiting for friends…</p>:
    game.options?<div className="rg-options">{game.options.map(option=>
      <button key={option} onClick={()=>send('guess',option)}>{option}</button>)}</div>:
    <form className="rg-row" onSubmit={e=>{e.preventDefault();if(guess.trim()){send('guess',guess);setGuess('')}}}>
     <input aria-label="Your guess" placeholder={game.tries?'Try again · '+(20-game.tries)+' left':game.artist?'What is it?':'Movie title…'} value={guess} maxLength={80} onChange={e=>setGuess(e.target.value)}/>
     <button>Guess</button>
    </form>}
 </div>
}

export default function RoomGames({api,path,data,party,onGame,children,cameras}){
 const arcade=useRef(null)
 const body=useRef(null)
 const [full,setFull]=useState(false)
 const [screenError,setScreenError]=useState('')
 useEffect(()=>{
   const sync=()=>setFull(document.fullscreenElement===arcade.current)
   document.addEventListener('fullscreenchange',sync)
   return ()=>document.removeEventListener('fullscreenchange',sync)
 },[])
 const me=data.members.find(m=>m.me)?.key
 const [pending,setPending]=useState([])
 const queue=useRef(Promise.resolve())
 const generation=useRef(0)
 const game=pending.reduce((g,m)=>g?.id===m.id&&g.step===m.step?predictClassic(g,m.value,me):g,party?.game)
 const [gridSize,setGridSize]=useState(3)
 const [toggle,setToggle]=useState({id:null,open:false})
 const [error,setError]=useState('')
 const [difficulty,setDifficulty]=useState(null)
 const [goal,setGoal]=useState(null)
 const target=goal??game?.target??500
 const winners=game?.winners
 const level=difficulty||game?.level||'Easy'
 const id=game?.id||null
 const open=full||(toggle.id===id?toggle.open:!!id)
 useEffect(()=>{
   if(full) body.current?.scrollTo(0,0)
 },[id,full])
 async function expand(){
   setScreenError('')
   setToggle({id,open:true})
   try{
     if(full) await document.exitFullscreen()
     else await arcade.current.requestFullscreen()
   }catch{setScreenError('Fullscreen is unavailable in this browser.')}
 }
 const [pair,setPair]=useState([])
 const players=[0,1].map(i=>data.members.some(m=>m.key===pair[i])?pair[i]:data.members[i]?.key)
 async function send(action,value,mode){
   setError('')
   const body={id,action,value,mode,level,target,players,gridSize,step:game?.step}
   const token=Symbol()
   const current=generation.current
   if(action==='move')setPending(p=>[...p,{id,step:game.step,value,token}])
   const request=queue.current.then(async()=>{
     if(current!==generation.current)return
     try{
       const result=await api(path+'/game',body)
       if(onGame)onGame(prev=>prev?.sequence>result.sequence?prev:{
         ...prev,game:result.game,sequence:result.sequence,latest:result.serverTime,offset:result.serverTime-Date.now()
       })
       if(action==='move')setPending(p=>p.filter(m=>m.token!==token))
     }catch(e){
       generation.current++
       setPending([])
       setError(e.response?.data?.message||e.message)
     }
   })
   queue.current=request
   return request
 }
 const score=k=>game?.scores[k]||0
 return <section className="rg" ref={arcade}>
   <div className="rg-top">
   <button className="rg-header" disabled={full} aria-expanded={open} onClick={()=>setToggle({id,open:!open})}>
     <Gamepad2 size={30}/><b>Room arcade</b>
     <span>{winners?'🏆 Match over':game?'Round '+game.number+' · '+(game.done?'Results':'Playing'):'10 games'}</span>
     {!full&&<ChevronDown style={{transform:open?'rotate(180deg)':'none'}}/>}
   </button>
   <button className="rg-expand" title={full?'Exit game fullscreen':'Fullscreen games'} aria-label={full?'Exit game fullscreen':'Fullscreen games'} onClick={expand}>
     {full?<Minimize size={20}/>:<Maximize size={20}/>}
   </button>
   </div>
   <div className="rg-viewport">
   {open&&<div className="rg-body" ref={body}>
    {screenError&&<p role="alert">{screenError}</p>}
    {children(full)}
    <div className="rg-row rg-scores"><Trophy size={17}/>
      {game&&<strong>First to {game.target??500}</strong>}
      {[...data.members].sort((a,b)=>score(b.key)-score(a.key)).map(m=>
       <span key={m.key}>{m.me?'You':m.name} <b key={score(m.key)}>{score(m.key)}</b>
       {game?.points?.[m.key]>0&&<small> +{game.points[m.key]}</small>}</span>)}
    </div>
    {winners&&<div className="rg-champ" role="status">
      <Trophy size={38}/>
      <strong>{winners.map(k=>data.members.find(m=>m.key===k)?.name||'Former player').join(' & ')}</strong>
      {winners.length>1?'Joint winners':'Winner'} · {score(winners[0])} points
    </div>}
    {game&&<Round key={id} game={game} me={me} send={send} offset={party.offset} data={data}/>}
    {(!game||game.done)&&<>
      <p>{winners?(data.host?'Pick a game for a rematch':'Waiting for a rematch'):data.host?'Pick '+(game?'the next':'a')+' game':'Waiting for the host to pick a game'}</p>
      {data.host&&(!game||winners)&&<div className="rg-row rg-level" role="group" aria-label="Winning score">
        <strong>First to</strong>
        {[300,500,1000].map(n=><button key={n} aria-pressed={target===n} onClick={()=>setGoal(n)}>{n} pts</button>)}
      </div>}
      <strong>Classics · 2 players · 150 points per win</strong>
      {data.host&&<div className="rg-row rg-level" role="group" aria-label="Dots and Boxes grid size">
       <strong>Dots and Boxes grid</strong>
       {[3,5,7].map(n=><button key={n} aria-pressed={gridSize===n} onClick={()=>setGridSize(n)}>{n} × {n}</button>)}
      </div>}
      {data.members.length<2?<p>Invite a friend to unlock Classics.</p>:data.host&&
       <div className="rg-row cb-select">{players.map((player,i)=>
        <label key={i}>Player {i+1} <select value={player} onChange={e=>{
          const next=[...players]
          if(next[1-i]===e.target.value) next[1-i]=player
          next[i]=e.target.value
          setPair(next)
        }}>{data.members.map(m=><option key={m.key} value={m.key}>{m.name}</option>)}</select></label>)}
        <small>Player 1 starts · Others can watch</small>
       </div>}
      <div className="rg-menu">{classics.map(([mode,icon,name,hint])=>
       <button key={mode} disabled={!data.host||data.members.length<2} onClick={()=>send('start',null,mode)}>
         <span>{icon}</span><b>{name}</b><small>{hint}</small>
       </button>)}</div>
      <strong>Party games · 100 points + seconds left</strong>
      {data.host&&<div className="rg-row rg-level" role="group" aria-label="Difficulty">
        <strong>Difficulty</strong>
        {['Easy','Medium','Hard'].map((label,i)=>
          <button key={label} aria-pressed={level===label} onClick={()=>setDifficulty(label)}>
            <span aria-hidden="true">{['●','◆','⚡'][i]}</span> {label}
          </button>)}
      </div>}
      <div className="rg-menu">{modes.map(([mode,icon,name,hint])=>
       <button key={mode} disabled={!data.host} onClick={()=>send('start',null,mode)}>
         <span>{icon}</span><b>{name}</b><small>{hint}</small>
       </button>)}</div>
      {game&&data.host&&<button onClick={()=>send('reset')}>Reset scores</button>}
    </>}
    {error&&<p role="alert">{error}</p>}
   </div>}
   {full&&cameras}
   </div>
 </section>
}
