import {useEffect,useRef,useState} from 'react'
import {PictureInPicture2} from 'lucide-react'

export default function FloatingCamera({people}){
 const pip=useRef(null)
 const tiles=useRef(new Map())
 const [open,setOpen]=useState(false)
 const [error,setError]=useState('')
 const [chosen,choose]=useState('')
 const docMode=!!window.documentPictureInPicture
 function close(){
   const current=pip.current
   pip.current=null
   if(current?.document)current.close()
   else if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{})
   setOpen(false)
 }
 useEffect(()=>()=>{const current=pip.current
   if(current?.document)current.close()
   else if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{})
 },[])
 useEffect(()=>{
   if(!open||!docMode||!pip.current?.document)return
   const doc=pip.current.document
   const map=tiles.current
   for(const [id,tile] of map){
     if(!people.some(p=>p.id===id)){
       tile.querySelector('video').srcObject=null
       tile.remove();map.delete(id)
     }
   }
   for(const person of people){
     let tile=map.get(person.id)
     if(!tile){
       tile=doc.createElement('section')
       tile.style.cssText='position:relative;min-width:0;min-height:0;overflow:hidden;border-radius:12px;background:#251931'
       const video=doc.createElement('video')
       video.autoplay=true;video.muted=true;video.playsInline=true
       video.style.cssText='width:100%;height:100%;object-fit:cover;position:absolute;inset:0'
       const label=doc.createElement('span')
       label.style.cssText='position:absolute;bottom:6px;left:6px;background:#181020ce;color:white;border-radius:14px;padding:4px 9px;font:600 12px system-ui'
       tile.append(video,label);doc.body.append(tile);map.set(person.id,tile)
     }
     const video=tile.querySelector('video')
     if(video.srcObject!==person.stream){video.srcObject=person.stream;video.play().catch(()=>{})}
     video.style.transform=person.mine?'scaleX(-1)':'none'
     tile.querySelector('span').textContent=person.name
   }
   doc.body.style.gridTemplateColumns=people.length>1?'repeat(2,minmax(0,1fr))':'1fr'
 },[people,open,docMode])
 async function toggle(){
   if(open){close();return}
   setError('')
   try{
     if(docMode){
       const win=await window.documentPictureInPicture.requestWindow({width:420,height:300})
       pip.current=win
       win.document.body.style.cssText='margin:0;padding:6px;box-sizing:border-box;background:#171020;display:grid;gap:6px;height:100vh;grid-auto-rows:minmax(0,1fr);overflow:hidden'
       win.addEventListener('pagehide',()=>{
         for(const tile of tiles.current.values())tile.querySelector('video').srcObject=null
         tiles.current.clear();pip.current=null;setOpen(false)
       },{once:true})
     }else{
       const person=people.find(p=>p.id===chosen)||people[0]
       const video=document.createElement('video')
       video.srcObject=person.stream;video.muted=true;video.playsInline=true
       video.style.cssText='position:fixed;width:1px;height:1px;pointer-events:none'
       document.body.append(video)
       try{await video.play();await video.requestPictureInPicture()}
       catch(e){video.srcObject=null;video.remove();throw e}
       pip.current=video
       video.addEventListener('leavepictureinpicture',()=>{video.srcObject=null;video.remove();pip.current=null;setOpen(false)},{once:true})
     }
     setOpen(true)
   }catch{setError('Floating cameras are unavailable in this browser.')}
 }
 if(!people.length&&!open)return null
 return <>
   {!docMode&&!open&&people.length>1&&<select aria-label="Camera to float" value={chosen||people[0].id} onChange={e=>choose(e.target.value)}>
     {people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
   </select>}
   <button onClick={toggle} aria-pressed={open}><PictureInPicture2 size={17}/>{open?'Close floating cameras':'Float cameras over apps'}</button>
   {error&&<small role="alert">{error}</small>}
 </>
}
