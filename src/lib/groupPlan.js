import {seats} from './seats.js'
export function suggest(taken,count,style='Center'){
 const groups=[]
 for(let i=0;i<seats.length;i++){
   const block=seats.slice(i,i+count)
   if(block.length!==count||block.some(s=>s.z!==block[0].z||taken.includes(s.id)))continue
   const gaps=block.at(-1).x-block[0].x+1-count
   const center=Math.abs(block.reduce((n,s)=>n+s.x,0)/count)
   const aisle=block.some(s=>[3,4,6,7].includes(+s.id[1]))
   const depth=Math.abs(block[0].z-(style==='Back'?10:style==='Front'?0:5))
   groups.push({ids:block.map(s=>s.id),cost:depth+center+20*gaps+(style==='Aisle'&&!aisle?15:0),gaps})
 }
 return groups.sort((a,b)=>a.cost-b.cost)[0]
}
export function rankShows(available,shows,members){
 return available.flatMap(s=>{
   const movie=shows.find(m=>m._id===s.movieId)
   if(!movie)return []
   const time=Date.parse(s.time)
   const end=time+60000*(movie.runtime||0)
   let score=0,hits=0
   for(const m of members){
     const p=m.plan
     if(p&&((p.from&&time<p.from)||(p.to&&end>p.to)||(p.budget&&s.price>p.budget)))return []
     if(p?.genre&&movie.genres?.some(g=>(g.name||g)===p.genre)){hits++;score+=2}
     score+=Number(m.movie===s.movieId)+3*Number(m.show===s.showId)
   }
   return [{...s,title:movie.title,score,hits}]
 }).sort((a,b)=>b.score-a.score||a.price-b.price||Date.parse(a.time)-Date.parse(b.time))
}
