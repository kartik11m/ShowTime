import { useLayoutEffect, useRef } from 'react'

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const easing='cubic-bezier(.18,.82,.22,1)'
let observer

// React 19 cleans up the callback ref even when filtering removes an unseen card.
export function revealFrame(node){
  if(!node || reduced() || !window.IntersectionObserver || !node.animate) return
  observer ??= new IntersectionObserver(entries=>{
    let index=0
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting) continue
      observer.unobserve(target)
      if(reduced() || target.matches(':hover,:focus-within')) continue
      const animation=target.animate([
        {clipPath:'inset(43% 0 round 12px)',opacity:.35,scale:'.96'},
        {clipPath:'inset(0 round 12px)',opacity:1,scale:'1'}
      ],{duration:560,delay:Math.min(index++,5)*55,fill:'backwards',easing})
      const finish=()=>animation.cancel()
      animation.finished.catch(()=>{}).finally(()=>target.removeEventListener('pointerenter',finish))
      target.addEventListener('pointerenter',finish)
    }
  },{threshold:.05})
  observer.observe(node)
  return ()=>observer.unobserve(node)
}

// Animate the grid cell separately from the poster's pointer-driven tilt.
export function usePosterLayout(){
  const grid=useRef(null)
  const positions=useRef(new Map())
  useLayoutEffect(()=>{
    const next=new Map()
    const parent=grid.current
    if(parent && !reduced()){
      for(const cell of parent.children){
        const left=cell.offsetLeft, top=cell.offsetTop
        const old=positions.current.get(cell)
        next.set(cell,{left,top})
        if(!old || (old.left===left && old.top===top)) continue
        cell.animate([
          {transform:'translate('+(old.left-left)+'px,'+(old.top-top)+'px)'},
          {transform:'translate(0,0)'}
        ],{duration:420,easing})
      }
    }
    positions.current=next
  })
  return grid
}
