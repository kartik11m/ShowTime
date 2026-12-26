import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Minus,Plus,Popcorn,X} from 'lucide-react'
import {useAppContext} from '../context/AppContext'
import {Product} from './SnackProduct'
import './ticketCheckout.css'

const money=value=>'$'+(value/100).toFixed(2)

export default function TicketCheckout({seats,price,busy,blocked,checkout,group,lobby}){
  const {axios}=useAppContext()
  const dialog=useRef(null)
  const [menu,setMenu]=useState([])
  const [error,setError]=useState(false)
  const [cart,setCart]=useState({})
  const [draft,setDraft]=useState({})
  const [category,setCategory]=useState('All')
  const tickets=Math.round(price*seats.length*100)
  const disabled=blocked || busy || !seats.length || !Number.isFinite(tickets)
  const products=menu.flatMap(m=>Object.entries(m.variants).map(([size,price])=>({
    sku:m.id+'-'+size,name:(size==='Classic'?'':size+' ')+m.name,price
  })))
  const sum=items=>products.reduce((total,p)=>total+p.price*(items[p.sku]||0),0)
  const snackTotal=sum(cart)
  const subtotal=sum(draft)
  const snacks=products.filter(p=>cart[p.sku]).map(({sku})=>({sku,quantity:cart[sku]}))
  const lobbySku=lobby && lobby.flavor.toLowerCase()+'-'+lobby.size
  async function load(){
    setError(false)
    try{
      const {data}=await axios.get('/api/snacks/menu',{timeout:8000})
      setMenu(data.menu)
    }catch{setError(true)}
  }
  function open(){
    setDraft(cart)
    if(!menu.length) load()
    dialog.current.showModal()
  }
  function change(sku,delta){
    setDraft(d=>({...d,[sku]:Math.min(10,Math.max(0,(d[sku]||0)+delta))}))
  }
  return <>
    {!!seats.length && <button disabled={disabled} onClick={open} aria-haspopup="dialog">
      <Popcorn size={17}/>{snackTotal?'Edit snacks · '+money(snackTotal):'Add snacks'}
    </button>}
    <button className="pay" disabled={disabled}
      onClick={()=>checkout(snackTotal?{snacks,snackTotal}:{})}>
      {busy?'Opening checkout…':(group?'Group checkout':'Checkout')+(tickets?' · '+money(tickets+snackTotal):'')}
    </button>
    {createPortal(<dialog ref={dialog} className="snacks tc-dialog" aria-label="Add snacks to tickets">
      <div className="sn-line tc-title">
        <div><h2>Snacks for your show</h2><small>Seats {seats.join(', ')} · Counter pickup</small></div>
        <button aria-label="Close snacks" onClick={()=>dialog.current.close()}><X/></button>
      </div>
      <div className="tc-scroll">
        {error?<button onClick={load}>Menu unavailable · Retry</button>:!menu.length?<p>Loading snacks…</p>:<>
          {lobbySku && !draft[lobbySku] && <button className="sn-check" onClick={()=>change(lobbySku,1)}>
            Add lobby pick · {lobby.size} {lobby.flavor} popcorn</button>}
          <div className="sn-tools"><nav>{['All',...new Set(menu.map(m=>m.category))].map(c=>
            <button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</nav></div>
          <div className="sn-grid" key={category}>{menu.filter(m=>category==='All'||category===m.category)
            .map(m=><Product key={m.id} item={m} cart={draft} change={change}/>)}</div>
        </>}
      </div>
      <div className="tc-summary">
        <div className="tc-items">{products.filter(p=>draft[p.sku]).map(p=>
          <div className="sn-line" key={p.sku}>
            <span>{p.name} · {money(p.price*draft[p.sku])}</span>
            <div className="sn-step">
              <button aria-label={'Remove one '+p.name} onClick={()=>change(p.sku,-1)}><Minus size={14}/></button>
              {draft[p.sku]}
              <button aria-label={'Add one '+p.name} disabled={draft[p.sku]>=10} onClick={()=>change(p.sku,1)}><Plus size={14}/></button>
            </div>
          </div>)}</div>
        <div className="sn-line" aria-live="polite"><small>Tickets {money(tickets)} + snacks {money(subtotal)}</small>
          <strong>{money(tickets+subtotal)}</strong></div>
        <button className="sn-check" disabled={disabled} onClick={()=>{setCart(draft);dialog.current.close()}}>
          {disabled?'Check seats':subtotal?'Save snacks & return to seats':'Continue without snacks'}
        </button>
      </div>
    </dialog>,document.body)}
  </>
}
