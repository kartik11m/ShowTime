// Predict the local move while the authoritative room update is in flight.
export function predictClassic(game,value,me){
 if(!game?.players||game.done||!Number.isInteger(value)) return game
 if(game.mode==='hands'){
   return game.players.includes(me)&&game.choice===undefined&&value>=0&&value<=2
     ? {...game,choice:value}:game
 }
 if(game.players[game.active]!==me) return game
 const next={...game,board:[...game.board],boxes:[...game.boxes],step:game.step+1}
 let again=false
 if(game.mode==='take'){
   if(value<1||value>3||value>game.remaining)return game
   next.remaining-=value
 }else{
   let index=value
   if(game.mode==='four'){
     if(value<0||value>6)return game
     while(index+7<42&&!next.board[index+7])index+=7
   }
   if(next.board[index]!==0)return game
   next.board[index]=game.active+1
   if(game.mode==='boxes'){
     const n=game.gridSize||3, h=n*(n+1)
     for(let i=0;i<n*n;i++){
       const row=Math.floor(i/n),col=i%n,top=row*n+col,left=h+row*(n+1)+col
       if(!next.boxes[i]&&next.board[top]&&next.board[top+n]&&next.board[left]&&next.board[left+1]){
         next.boxes[i]=game.active+1
         again=true
       }
     }
   }
 }
 // Wait for the server to determine the winner and award points.
 if((game.mode==='boxes'&&next.boxes.every(Boolean))||
    (game.mode==='grid'&&next.board.every(Boolean))||
    (game.mode==='take'&&!next.remaining)) return game
 if(!again)next.active=1-game.active
 return next
}
