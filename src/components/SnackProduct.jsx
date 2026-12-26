import {useState} from 'react'
import {Check,Plus} from 'lucide-react'
import SnackArt from './SnackArt'
import '../pages/snacks.css'

const money=cents=>'$'+(cents/100).toFixed(2)
export function Product({item,cart,change}){
  const sizes=Object.keys(item.variants)
  const [size,setSize]=useState(sizes[0])
  const sku=item.id+'-'+size
  const quantity=cart[sku] || 0
  const saving={duo:200,solo:100}[item.id]
  return <article className={'sn-card sn-'+item.id}>
    <div className="sn-picture"><SnackArt id={item.id}/>{saving && <b>Save {money(saving)}</b>}</div>
    <div className="sn-body">
      <h3>{item.name}</h3><p>{item.description}</p>
      {sizes.length>1 && <div className="sn-sizes">{sizes.map(s=><button key={s} aria-pressed={s===size} onClick={()=>setSize(s)}>{s}</button>)}</div>}
      <div className="sn-price"><strong>{money(item.variants[size])}</strong>
        <button disabled={quantity>=10} onClick={()=>change(sku,1)} aria-label={'Add '+item.name+' '+size}>
          {quantity?<Check size={16}/>:<Plus size={16}/>}{quantity?quantity+' added':'Add'}
        </button>
      </div>
    </div>
  </article>
}

