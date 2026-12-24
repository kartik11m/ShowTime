import * as T from 'three'

export const stations={
  popcorn:{side:-1,z:5.1},
  tickets:{side:-1,z:12},
  arcade:{side:1,z:5.1},
  screen:{side:1,z:12}
}

export function buildWing(scene) {
  const cube=new T.BoxGeometry()
  const sphere=new T.SphereGeometry(1,12,8)
  const drum=new T.CylinderGeometry(1,.82,1,24)
  const gold=0xd7a255, ink=0x151224, red=0x9f1831, ivory=0xffda90
  const targets=[],doors=[],lights=[],meters=[],tiles=[],materials=new Map()
  const group=new T.Group()
  scene.add(group)
  let parent,zone
  function solid(color,x,y,z,w,h,d,lit=false,geometry=cube) {
    const key=color+'-'+lit
    if(!materials.has(key)) materials.set(key,lit ? new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:.43,metalness:color===gold ? .46 : .12}))
    const mesh=new T.Mesh(geometry,materials.get(key))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    parent.add(mesh)
    return mesh
  }
  function sign(text,x,y,z,w,h,color='#ffda91',bg='#211425'){
    const canvas=document.createElement('canvas')
    canvas.width=768
    canvas.height=Math.round(768*h/w)
    const c=canvas.getContext('2d')
    c.fillStyle=bg
    c.fillRect(0,0,canvas.width,canvas.height)
    c.textAlign='center'
    c.textBaseline='middle'
    c.shadowColor=color
    c.shadowBlur=14
    c.fillStyle=color
    c.font='bold '+Math.round(canvas.height*.64)+'px Georgia'
    c.fillText(text,384,canvas.height*.53,710)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    board.position.set(x,y,z)
    parent.add(board)
  }
  function start(name,title){
    zone=name
    parent=new T.Group()
    group.add(parent)
    const {side,z}=stations[name]
    parent.position.set(side*8.8,0,z)
    parent.rotation.y=-side*Math.PI/2
    parent.userData.zone=name
    targets.push(parent)
    solid(ink,0,2.45,0,5.75,4.9,.2)
    solid(gold,0,4.36,.47,5.64,1,.93)
    sign(title,0,4.36,.95,5.48,.87,name==='arcade'?'#83fff5':'#ffdf97')
    for(const s of [-1,1]){
      solid(gold,s*2.72,2,.26,.14,4,.5)
      solid(ivory,s*2.72,2,.53,.04,3.68,.03,true)
      const bulbs=new T.InstancedMesh(sphere,new T.MeshBasicMaterial({color:ivory}),21)
      const transform=new T.Matrix4().makeScale(.045,.045,.045)
      for(let i=-10;i<=10;i++){
        transform.setPosition(i*.258,4.36+s*.46,.98)
        bulbs.setMatrixAt(i+10,transform)
      }
      parent.add(bulbs)
      lights.push(bulbs)
    }
    const light=new T.PointLight(zone==='arcade'?0xbb89ff:0xffb477,16,6)
    light.position.set(0,3.65,2.17)
    parent.add(light)
  }
  function counter(){
    solid(red,0,.61,1,5.25,1.22,1.68)
    for(let i=-18;i<=18;i++) solid(i%3 ? 0x6f162a:gold,i*.14,.61,1.85,.034,1.1,.05)
    solid(gold,0,1.23,1,5.5,.12,2.02)
    solid(ink,0,1.35,1,5.57,.15,2.06)
    solid(ivory,0,1.25,2.03,5.46,.036,.03,true)
    solid(gold,0,.08,1.85,5.38,.14,.1)
  }
  start('popcorn','P O P C O R N')
  counter()
  for(const x of [-2.3,-.26]){
    for(const z of [.58,1.69]) solid(gold,x,2.31,z,.065,1.8,.065)
  }
  solid(red,-1.28,3.27,1.1,2.26,.36,1.37)
  sign('HOT & FRESH',-1.28,3.27,1.8,2.12,.32,'#fff1bf','#92172a')
  solid(ivory,-1.28,3.06,1.1,2,.065,1.12,true)
  solid(gold,-1.28,2.69,1.1,.47,.39,.47,false,drum)
  const corn=new T.InstancedMesh(new T.DodecahedronGeometry(.101),
    new T.MeshStandardMaterial({color:0xffdf8e}),385)
  const matrix=new T.Matrix4()
  for(let i=0;i<385;i++){
    const x=Math.random()*1.89-.945
    matrix.makeTranslation(-1.28+x,1.47+Math.random()*.35+.21*(1-x*x),.61+Math.random())
    corn.setMatrixAt(i,matrix)
  }
  parent.add(corn)
  for(let i=0;i<3;i++){
    const x=.36+i*.78
    solid(i===1?0xf7ddae:red,x,1.8,1.4,.32,.74,.32,false,drum)
    solid(ivory,x,2.14,1.4,.335,.09,.335,false,drum)
    for(let k=0;k<12;k++) solid(0xffdc88,x+Math.cos(k)*.19,2.22+(k%3)*.044,1.4+Math.sin(k)*.19,.113,.12,.113,false,sphere)
  }
  sign('SWEET  /  SALTY',1.12,2.95,.2,2.62,.48)

  start('tickets','B O X   O F F I C E')
  counter()
  for(const x of [-1.23,1.23]){
    solid(0x273044,x,2.54,.42,2.32,2.44,.12)
    solid(gold,x,2.35,.52,.41,.41,.08,false,sphere)
    for(let i=-2;i<=2;i++) solid(ink,x,2.35+i*.09,.61,.43,.033,.02)
    solid(ink,x,1.46,1.5,1.28,.09,.53)
    sign('TICKETS',x,3.38,.58,1.96,.42)
    for(let i=0;i<3;i++)solid(0xf4d59c,x+.09*i,1.52+i*.018,1.56,.47,.016,.21)
  }
  sign('SHOWTIME',0,.68,1.9,2.4,.44)

  start('arcade','A R C A D E')
  for(const s of [-1,1]){
    const x=s*1.18
    const tint=s===-1 ? 0x64ffeb : 0xff66bf
    const game=new T.Group()
    const base=parent
    parent=game
    base.add(game)
    game.userData.zone=s===-1?'pulse':'pairs'
    solid(0x292339,x,1.73,.92,1.82,3.46,1.2)
    solid(ink,x,2.39,1.56,1.61,1.26,.18)
    for(const edge of [-1,1]) solid(tint,x+edge*.85,1.73,1.54,.04,3.43,.04,true)
    sign(s===-1?'PULSE':'PAIRS',x,3.24,1.56,1.57,.39,s===-1?'#73fff1':'#ff79bf')
    sign('PRESS START',x,.94,1.56,1.32,.32)
    solid(ink,x,1.51,1.68,1.86,.22,.85)
    solid(tint,x,1.53,2.11,1.82,.043,.03,true)
    solid(gold,x-.46,1.77,1.82,.039,.3,.039)
    solid(red,x-.46,1.96,1.82,.119,.119,.119,false,sphere)
    for(let i=0;i<3;i++) solid(i===1?ivory:tint,x+.13+i*.23,1.65,1.9,.09,.09,.09,true,drum)
    for(let i=0;i<9;i++){
      if(s===-1) meters.push(solid(tint,x+(i-4)*.155,2.4,1.67,.084,.2+.67*Math.abs(Math.sin(i)),.03,true))
      else tiles.push(solid(i%3===0?ivory:tint,x+(i%3-1)*.34,2.39+(Math.floor(i/3)-1)*.33,1.68,.26,.26,.03,true))
    }
    parent=base
  }

  start('screen','A U D I T O R I U M')
  for(const side of [-1,1]){
    const leaf=new T.Group()
    const base=parent
    base.add(leaf)
    parent=leaf
    doors.push(leaf)
    solid(red,side*1.07,1.94,.52,2.13,3.88,.23)
    for(const x of [.06,.27,1.95]) solid(gold,side*x,1.97,.66,.051,3.81,.06)
    solid(gold,side*.66,1.44,.73,.92,.11,.16)
    solid(gold,side*1.06,2.61,.67,.5,.5,.07,false,sphere)
    solid(0x40172a,side*1.06,2.61,.74,.43,.43,.04,false,sphere)
    solid(ivory,side*1.06,2.61,.78,.4,.06,.03,true)
    parent=base
    solid(gold,side*2.23,1.96,.74,.14,3.91,.38)
  }
  // A rear facade closes the room behind the entrance.
  parent=group
  solid(0x291825,0,3.4,17.6,20,7,.29)
  for(let i=-18;i<=18;i++)solid(gold,i*.5,3.4,17.4,.035,6.8,.08)
  const rear=new T.Group()
  group.add(rear)
  rear.position.set(0,0,17.28)
  rear.rotation.y=Math.PI
  parent=rear
  sign('S H O W T I M E',0,3.1,.1,9,1.56)
  for(const x of [-5,5]) solid(ivory,x,3,.1,.12,4,.12,true)
  return {
    targets,
    animate(t,opening){
      doors.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*opening*2.25})
      lights.forEach((row,i)=>row.material.color.setScalar(.84+.16*Math.sin(t*.005+i)))
      meters.forEach((bar,i)=>{bar.scale.y=.19+.76*Math.abs(Math.sin(t*.003+i*.63))})
      tiles.forEach((tile,i)=>{tile.rotation.z=.2*Math.sin(t*.002+i)})
      for(let i=360;i<385;i++){
        const f=(t*.00085+i*.193)%1
        matrix.makeTranslation(-1.28+.77*Math.sin(i*17),1.82+3.56*f*(1-f),1.25+Math.cos(i)*.35)
        corn.setMatrixAt(i,matrix)
      }
      corn.instanceMatrix.needsUpdate=true
    }
  }
}
