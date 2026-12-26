import {useCallback,useEffect,useRef,useState} from 'react'
import {useClerk,useUser} from '@clerk/clerk-react'
import {useLocation,useNavigate} from 'react-router-dom'
import {ArrowRight,Minus,Plus,Popcorn,ShoppingBag,Trash2,X} from 'lucide-react'
import {useAppContext} from '../context/AppContext'
import SnackArt from '../components/SnackArt'
import {Product} from '../components/SnackProduct'
import {PickupSettings} from '../components/PickupAlerts'

const money=cents=>'$'+(cents/100).toFixed(2)
const storage='showtime.counter'
const statusLabel={paid:'Preparing',ready:'Ready for pickup',collected:'Collected'}
function loadTray(){
  try{return JSON.parse(sessionStorage.getItem(storage)) || {}}catch{return {}}
}
function OrderList({orders,staff,update,busy}){
  return <div className="sn-orders">{orders.map(order=><article key={order._id} data-stage={order.status}>
    <div className="sn-line"><strong>{statusLabel[order.status]}</strong><b>{money(order.total)}</b></div>
    <small>{new Date(order.paidAt).toLocaleString()}</small>
    <h3>{order.code}</h3>
    {order.items.map(i=><div key={i.sku}>{i.quantity} × {i.name}</div>)}
    {staff && order.status!=='collected'?<button className="sn-check" disabled={busy} onClick={()=>update(order)}>
      {order.status==='paid'?'Mark ready':'Confirm collection'}</button>:
      order.status!=='collected' && <p>Show this code at the popcorn counter when ready.</p>}
  </article>)}</div>
}

export default function Snacks({staff=false}){
  const {user}=useUser()
  const code=useLocation().hash.slice(1)
  return <Counter key={(user?.id || 'guest')+code} staff={staff} code={staff?code:''}/>
}

function Counter({staff,code}){
  const {axios,getToken}=useAppContext()
  const {user,isLoaded}=useUser()
  const {openSignIn}=useClerk()
  const {state,search}=useLocation()
  const navigate=useNavigate()
  const order=new URLSearchParams(search).get('order')
  const [catalog,setCatalog]=useState(null)
  const [category,filter]=useState('All')
  const [tray,setTray]=useState(loadTray)
  const [orders,setOrders]=useState(null)
  const [confirmed,setConfirmed]=useState(false)
  const [history,toggle]=useState(!!order || new URLSearchParams(search).has('orders'))
  useEffect(()=>{if(new URLSearchParams(search).has('orders')) toggle(true)},[search])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [syncError,setSyncError]=useState('')
  const [revision,reload]=useState(0)
  const basket=useRef(null)
  const [trayVisible,setTrayVisible]=useState(false)
  const cart=tray.items || {}
  const api=useCallback(async(path,body)=>{
    const token=await getToken()
    const {data}=await axios({url:'/api/snacks/'+path,method:body?'post':'get',data:body,
      headers:{Authorization:'Bearer '+token},timeout:18000})
    if(data.success===false) throw Error(data.message)
    return data
  },[axios,getToken])

  useEffect(()=>{
    window.scrollTo(0,0)
    if(staff) return
    axios.get('/api/snacks/menu',{timeout:10000}).then(({data})=>setCatalog(data))
      .catch(()=>setError('The menu couldn’t load. Please retry.'))
  },[staff,axios,revision])
  useEffect(()=>{
    if(!state?.snack || staff) return
    const sku=state.snack.flavor.toLowerCase()+'-'+state.snack.size
    setTray(t=>({items:{...t.items,[sku]:t.items?.[sku] || 1}}))
    navigate('/snacks',{replace:true,state:null})
  },[state,staff,navigate])
  useEffect(()=>{if(!staff) sessionStorage.setItem(storage,JSON.stringify(tray))},[tray,staff])
  useEffect(()=>{
    if(!basket.current) return
    const observer=new IntersectionObserver(([entry])=>setTrayVisible(entry.isIntersecting))
    observer.observe(basket.current)
    return ()=>observer.disconnect()
  },[catalog])
  useEffect(()=>{
    if(!user || (!staff && !history)) return
    let active=true,timer
    async function sync(){
      try{
        const data=await api(staff?'queue'+(code?'?code='+encodeURIComponent(code):''):'orders'+(order && !confirmed?'?order='+encodeURIComponent(order):''))
        if(!active) return
        setSyncError('')
        setOrders(data.orders)
        if(data.confirmation && data.confirmation!=='pending'){
          setConfirmed(true)
          setTray(t=>t.order===order?{}:t)
        }
      }catch(e){if(active) setSyncError(e.response?.data?.message || 'Could not refresh orders. Retrying…')}
      if(active) timer=setTimeout(sync,5000)
    }
    sync()
    return ()=>{active=false;clearTimeout(timer)}
  },[api,staff,history,order,confirmed,user,revision,code])

  function change(sku,delta){
    setError('')
    setTray(t=>({items:{...t.items,[sku]:Math.max(0,Math.min(10,(t.items?.[sku]||0)+delta))}}))
  }
  const menu=catalog?.menu || []
  const lines=menu.flatMap(m=>Object.entries(m.variants).map(([size,price])=>{
    const sku=m.id+'-'+size
    return {sku,name:m.name,size,price,quantity:cart[sku]}
  })).filter(i=>i.quantity>0)
  const total=lines.reduce((sum,i)=>sum+i.price*i.quantity,0)
  const count=lines.reduce((sum,i)=>sum+i.quantity,0)
  async function checkout(){
    if(!user) return openSignIn({forceRedirectUrl:location.origin+'/snacks'})
    setBusy(true)
    setError('')
    const request=tray.request || crypto.randomUUID()
    setTray({...tray,request})
    try{
      const result=await api('checkout',{request,cart:lines.map(({sku,quantity})=>({sku,quantity}))})
      sessionStorage.setItem(storage,JSON.stringify({...tray,request,order:result.order}))
      window.location.assign(result.url)
    }catch(e){setError(e.response?.data?.message || 'Could not open checkout. Please retry.');setBusy(false)}
  }
  async function update(item){
    if(item.status==='ready' && !window.confirm('Hand over order '+item.code+' and mark collected?')) return
    setBusy(true)
    try{
      await api('queue/'+item._id,{status:item.status==='paid'?'ready':'collected'})
      reload(x=>x+1)
    }catch(e){setSyncError(e.response?.data?.message || e.message)}
    finally{setBusy(false)}
  }
  const receipts=<>
    {syncError && <p role="alert">{syncError}</p>}
    {!user && isLoaded?<button className="sn-check" onClick={()=>openSignIn({forceRedirectUrl:location.href})}>Sign in to see orders</button>:
    !orders?<p>Loading orders…</p>:<>
      {order && !confirmed && !syncError && <p role="status">Checking payment with Stripe…</p>}
      {!orders.length && !order && <p>{code?'Pickup code not found.':staff?'No active orders yet.':'No paid orders yet.'}</p>}
      <OrderList orders={orders} staff={staff} update={update} busy={busy}/>
    </>}
  </>
  if(staff) return <section className="snacks sn-staff">
    <header className="sn-banner">
      <div><small><Popcorn size={17}/> Cinema counter</small><h1>{code?'Verify pickup':'Snack orders'}</h1>
      {orders && !code && <p>{orders.filter(o=>o.status==='paid').length} preparing · {orders.filter(o=>o.status==='ready').length} ready for pickup</p>}</div>
      <SnackArt id="duo"/>
    </header>
    {code && <button className="underline" onClick={()=>navigate('/admin/snacks')}>All snack orders</button>}
    {receipts}</section>
  return <main className="snacks sn-page">
    <header className="sn-banner">
      <div><small><Popcorn size={17}/>Cinema pickup</small>
        <h1>Snack bar</h1><p>Order ahead. Pick up at the popcorn counter.</p></div>
      <SnackArt id="duo"/>
    </header>
    <div className="sn-line sn-tools">
      <nav>{['All',...new Set(menu.map(m=>m.category))].map(c=><button key={c} aria-pressed={category===c}
        onClick={()=>filter(c)}>{c}</button>)}</nav>
      <button onClick={()=>{toggle(!history);if(order) navigate('/snacks',{replace:true})}}>
        {history?<X size={17}/>:<ShoppingBag size={17}/>} {history?'Close orders':'My orders'}</button>
    </div>
    <PickupSettings/>
    {history && <section className="sn-history"><h2>{confirmed?'Payment confirmed':'My orders'}</h2>{receipts}</section>}
    {search.includes('cancelled=1') && <p role="status">Checkout cancelled. Your tray is saved.</p>}
    {!catalog ? <p role="status">{error || 'Opening the snack bar…'} {error && <button onClick={()=>{setError('');reload(x=>x+1)}}>Retry</button>}</p>:
    <div className="sn-layout" inert={busy}>
      <div className="sn-grid" key={category}>{menu.filter(m=>category==='All'||category===m.category)
        .map(m=><Product key={m.id} item={m} cart={cart} change={change}/>)}</div>
      <aside ref={basket} className="sn-tray" id="tray">
        <div className="sn-line"><h2>Your tray</h2><b key={count}>{count}</b></div>
        {!count && <div className="sn-empty"><Popcorn size={44}/><p>Add a snack to get started.</p></div>}
        {lines.map(i=><div className="sn-item" key={i.sku}>
          <div className="sn-line"><strong>{i.name}</strong><b>{money(i.price*i.quantity)}</b></div>
          <div className="sn-line"><small>{i.size==='Classic'?'':i.size}</small>
            <div className="sn-step">
              <button aria-label={'Remove one '+i.name} onClick={()=>change(i.sku,-1)}>{i.quantity===1?<Trash2 size={15}/>:<Minus size={15}/>}</button>
              {i.quantity}<button aria-label={'Add one '+i.name} disabled={i.quantity>=10} onClick={()=>change(i.sku,1)}><Plus size={15}/></button>
            </div>
          </div>
        </div>)}
        <div className="sn-line sn-total" aria-live="polite"><strong>Total</strong><strong>{money(total)}</strong></div>
        <button className="sn-check" disabled={!count||busy||!isLoaded} onClick={checkout}>
          {busy?'Opening Stripe…':user?'Checkout':'Sign in to order'}<ArrowRight size={18}/></button>
        <small>{catalog.test?'Stripe test mode · No real charge':'Stripe checkout · USD'} · Pickup only</small>
        {error && <p role="alert">{error}</p>}
      </aside>
      {!!count && !trayVisible && <a className="sn-jump" href="#tray"><ShoppingBag size={17}/>View tray ({count}) · {money(total)}</a>}
    </div>}
  </main>
}
