import {useId} from 'react'

function Cup({lime=false}){
  return <g transform="rotate(9 130 96)">
    <path d="M133 57L144 13H173" stroke="#fff4dd" strokeWidth="8" fill="none"/>
    <path d="M85 52L96 166Q130 178 164 166L176 52Z" fill={lime?'#46ad71':'#d82543'}/>
    <path d="M89 100Q125 64 173 92L170 118Q124 93 93 134Z" fill="#fff4df"/>
    <path d="M145 54L141 171L164 166L176 52Z" fill="#340f2d" opacity=".2"/>
    <path d="M81 57V48L91 43H171L180 48V57Z" fill="#fff8ec"/>
    <text x="130" y="111" textAnchor="middle" transform="rotate(-12 130 100)" fill="#161220" style={{font:'22px Anton, Impact'}}> {lime?'FIZZ':'COLA'} </text>
    {lime && <g transform="translate(85 65)"><circle r="25" fill="#ceef65"/><circle r="19" fill="#95cd39"/>{[0,45,90,135].map(a=><path key={a} transform={'rotate('+a+')'} d="M-20 0H20" stroke="#fbffba" strokeWidth="2"/>)}</g>}
  </g>
}

function Bucket({id}){
  const color=id==='caramel'?'#e47a20':id==='chili'?'#a91932':'#e72944'
  return <g transform="rotate(-9 130 96)">
    {Array.from({length:33},(_,i)=>{
      const x=70+(i%9)*15+(i*19%9)
      const y=72-Math.floor(i/9)*15+Math.abs(x-130)*.28
      return <g key={i} transform={'translate('+x+' '+y+') rotate('+i*53+')'} fill={id==='caramel'?'#f6a840':'#fff1b6'} stroke="#eba337" strokeWidth="1.5">
        <path d="M-10 1Q-19-10-6-11Q2-20 8-9Q20-4 10 5Q9 17-2 10Q-15 14-10 1Z"/>
        <path d="M-5 3Q-3-6 4-3" fill="none" strokeWidth="4"/>
      </g>
    })}
    <path d="M54 70H206L182 164Q130 180 78 164Z" fill="#fff4d9"/>
    {[0,1,2,3,4].map(i=><path key={i} d={`M${55+i*33} 72h18L${90+i*23} 167h-12Z`} fill={color}/>)}
    <path d="M171 70H206L182 164L150 170Z" fill="#501424" opacity=".19"/>
    <rect x="49" y="65" width="162" height="12" rx="6" fill="#fff4d9"/>
    <ellipse cx="130" cy="119" rx="48" ry="29" fill="#221624" stroke="#ffdb8a" strokeWidth="4"/>
    <text x="130" y="129" textAnchor="middle" fill="#fff2d7" style={{font:'26px Anton, Impact'}}>POP!</text>
    {id==='chili' && <path d="M182 145Q210 150 222 108Q230 164 179 159Z" fill="#ff4c29"/>}
  </g>
}

export default function SnackArt({id}){
  const shade=useId()
  return <svg className="sn-art" viewBox="0 0 260 190" aria-hidden="true">
    <defs><radialGradient id={shade}><stop stopColor="#260e17" stopOpacity=".5"/><stop offset="1" stopColor="#260e17" stopOpacity="0"/></radialGradient></defs>
    <ellipse cx="130" cy="169" rx="115" ry="19" fill={'url(#'+shade+')'}/>
    {id==='duo' || id==='solo'?<>
      {id==='duo' && <g transform="translate(-28 14) scale(.81) rotate(-24 130 96)"><Cup/></g>}
      <g transform="translate(77 15) scale(.82)"><Cup/></g>
      <g transform={id==='duo'?'translate(28 42) scale(.8)':'translate(-12 32) scale(.85)'}><Bucket/></g>
    </>:id==='cola'||id==='lime'?<Cup lime={id==='lime'}/>:id==='hotdog'?
      <g transform="rotate(-25 130 95)">
        <rect x="29" y="52" width="205" height="98" rx="48" fill="#da732c"/>
        <rect x="29" y="46" width="205" height="91" rx="44" fill="#ffc469"/>
        <rect x="17" y="69" width="226" height="48" rx="24" fill="#ba392a"/>
        <path d="M32 96Q48 62 66 96T100 96T134 96T168 96T202 96T230 96" fill="none" stroke="#ffda54" strokeWidth="9" strokeLinecap="round"/>
      </g>:id==='nachos'?<>
        {Array.from({length:10},(_,i)=><path key={i} d="M0-43L-41 29H41Z" transform={'translate('+(57+i*43%146)+' '+(67+i*13%55)+') rotate('+i*47+')'} fill={i%2?'#ffbc32':'#ffdf73'} stroke="#db7128" strokeWidth="5" strokeLinejoin="round"/>)}
        <path d="M23 106H236L199 158H59Z" fill="#e83a45"/><path d="M30 110H230" stroke="#fff7da" strokeWidth="8"/>
        <ellipse cx="183" cy="142" rx="39" ry="22" fill="#ffad19" stroke="#fff6da" strokeWidth="8"/>
      </>:<Bucket id={id}/>}
  </svg>
}
