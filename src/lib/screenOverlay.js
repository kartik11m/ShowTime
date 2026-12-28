// Composite the camera into the outgoing screen track. Source audio stays separate.
export function screenOverlay(screen,camera,corner){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx||!canvas.captureStream) return null
 const makeVideo=stream=>{
   const video=document.createElement('video')
   video.muted=true
   video.playsInline=true
   video.srcObject=stream
   video.play().catch(()=>{})
   return video
 }
 const source=makeVideo(new MediaStream([screen]))
 const cam=makeVideo(camera)
 const settings=screen.getSettings()
 const scale=Math.min(1,1920/(settings.width||1920),1080/(settings.height||1080))
 canvas.width=Math.round((settings.width||1920)*scale)
 canvas.height=Math.round((settings.height||1080)*scale)
 let stopped=false,last=0
 function paint(now){
   if(stopped)return
   if(now-last>=33&&source.readyState>=2){
     last=now
     ctx.drawImage(source,0,0,canvas.width,canvas.height)
     if(cam.readyState>=2&&cam.videoWidth){
       const size=Math.round(Math.min(canvas.width,canvas.height)*.24)
       const pad=Math.round(size*.12)
       const x=corner.includes('left')?pad:canvas.width-size-pad
       const y=corner.includes('top')?pad:canvas.height-size-pad
       ctx.save()
       ctx.beginPath()
       ctx.arc(x+size/2,y+size/2,size/2,0,Math.PI*2)
       ctx.clip()
       const side=Math.min(cam.videoWidth,cam.videoHeight)
       ctx.translate(x+size,y)
       ctx.scale(-1,1)
       ctx.drawImage(cam,(cam.videoWidth-side)/2,(cam.videoHeight-side)/2,side,side,0,0,size,size)
       ctx.restore()
       ctx.strokeStyle='#ffcc88'
       ctx.lineWidth=Math.max(2,size*.018)
       ctx.beginPath()
       ctx.arc(x+size/2,y+size/2,size/2-ctx.lineWidth/2,0,Math.PI*2)
       ctx.stroke()
     }
   }
 }
 // Follow both sources so a slow camera does not cap the shared video frame rate.
 const callbacks=[]
 function follow(video){
   if(!video.requestVideoFrameCallback)return
   const entry={video,id:0}
   function tick(now){
     if(stopped)return
     paint(now)
     entry.id=video.requestVideoFrameCallback(tick)
   }
   entry.id=video.requestVideoFrameCallback(tick)
   callbacks.push(entry)
 }
 follow(source)
 follow(cam)
 const fallback=!source.requestVideoFrameCallback?setInterval(()=>paint(performance.now()),33):null
 const stream=canvas.captureStream(30)
 return {stream,track:stream.getVideoTracks()[0],stop(){
   stopped=true
   callbacks.forEach(({video,id})=>video.cancelVideoFrameCallback?.(id))
   clearInterval(fallback)
   stream.getTracks().forEach(t=>t.stop())
   source.pause();cam.pause()
   source.srcObject=null;cam.srcObject=null
 }}
}
