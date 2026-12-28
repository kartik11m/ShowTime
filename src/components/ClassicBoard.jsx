import './classicBoard.css'

const hands=['✊ Rock','✋ Paper','✌️ Scissors']

function Boxes({board,boxes,can,move}){
 const n=Math.sqrt(boxes.length)||3, width=2*n+1
 return <div className="cb-boxes">
  <div className="cb-box-grid" style={{'--n':n}}>
  {Array.from({length:width*width},(_,i)=>{
    const x=i%width,y=Math.floor(i/width)
    if(!(x%2||y%2)) return <i key={i}/>
    if(x%2&&y%2){
      const owner=boxes[(y-1)/2*n+(x-1)/2]
      return <span key={i} className={'cb-p'+owner}>{['','X','O'][owner]}</span>
    }
    const edge=x%2?y/2*n+(x-1)/2:n*(n+1)+(y-1)/2*(n+1)+x/2
    return <button key={i} className={'cb-p'+board[edge]+(x%2?' horizontal':' vertical')}
     aria-label={'Edge '+(edge+1)} disabled={!can||!!board[edge]} onClick={()=>move(edge)}/>
  })}
  </div>
 </div>
}

export default function ClassicBoard({game,me,data,send,seconds,title}){
 const {players,mode,active,board,done,result,choice,remaining,boxes}=game
 const name=k=>data.members.find(m=>m.key===k)?.name||'Left room'
 const simultaneous=mode==='hands'
 const can=!done&&seconds>0&&(simultaneous?players.includes(me)&&choice===undefined:players[active]===me)
 const move=n=>send('move',n)
 const status=done?(result==='tie'?'Draw · no points':result?name(result)+' wins · +150':'Round ended · no points'):
   !seconds?'Time up':simultaneous?(choice!==undefined?'Locked · '+hands[choice]:'Choose in secret'):
   can?'Your turn':name(players[active])+' to play'
 return <div className="rg-round cb">
   <div className="rg-row"><strong>ROUND {game.number} · {title}</strong>
    {!done&&<span>Live · No time limit</span>}
    {data.host&&!done&&<button onClick={()=>send('reveal')}>End round</button>}
   </div>
   <div className="cb-pair">{players.map((k,i)=><strong key={k} className={'cb-p'+(i+1)}>
     {name(k)}{k===me?' (you)':''}
     {mode==='grid'&&[' · X',' · O'][i]}
     {mode==='boxes'&&' · '+['X','O'][i]+' · '+boxes.filter(n=>n===i+1).length}
     {done&&simultaneous&&' · '+(hands[game.hands?.[k]]||'No choice')}
   </strong>)}</div>
   <h3 key={status} role="status">{status}</h3>
   {simultaneous&&<div className="cb-actions">{hands.map((label,i)=>
     <button key={label} aria-pressed={choice===i} disabled={!can} onClick={()=>move(i)}>{label}</button>)}</div>}
   {mode==='take'&&<>
     <p>Take 1–3 stars. Take the last one to win.</p>
     <div className="cb-stars" aria-label={remaining+' stars left'}>{Array.from({length:21},(_,i)=>
       <span key={i} style={{opacity:i<remaining?1:.1}}>★</span>)}</div>
     <div className="cb-actions">{[1,2,3].map(n=>
      <button key={n} disabled={!can||n>remaining} onClick={()=>move(n)}>Take {n}</button>)}</div>
   </>}
   {mode==='boxes'&&<>
     <p>Tap a line. Close a box to keep your turn. Most boxes wins.</p>
     <Boxes {...{board,boxes,can,move}}/>
   </>}
   {mode==='grid'&&<div className="cb-grid">{board.map((cell,i)=>
     <button key={i} className={'cb-p'+cell+(game.line?.includes(i)?' cb-win':'')} disabled={!can||!!cell}
      aria-label={'Square '+(i+1)+' '+['empty','X','O'][cell]} onClick={()=>move(i)}>
      {cell!==0&&<span>{['','X','O'][cell]}</span>}</button>)}</div>}
   {mode==='four'&&<>
     <p>Pick a column. Connect four of your color in any direction.</p>
     <div className="cb-four">{Array.from({length:7},(_,col)=>
      <button key={col} aria-label={'Column '+(col+1)} disabled={!can||!!board[col]} onClick={()=>move(col)}>
       {board.map((cell,i)=>i%7===col&&<i key={i+'-'+cell} className={'cb-p'+cell+(game.line?.includes(i)?' cb-win':'')}/>)}
      </button>)}</div>
   </>}
 </div>
}
