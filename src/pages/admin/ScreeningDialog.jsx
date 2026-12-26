import {useEffect,useRef,useState} from 'react'
import toast from 'react-hot-toast'
import {useAppContext} from '../../context/AppContext'

function localTime(value){
  const d=new Date(value)
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}

export default function ScreeningDialog({target,close}){
  const {show,action}=target
  const cancel=action==='cancel'
  const {axios,getToken}=useAppContext()
  const dialog=useRef(null)
  const [price,setPrice]=useState(show.showPrice)
  const [time,setTime]=useState(localTime(show.showDateTime))
  const [expected,setExpected]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const url='/api/admin/screenings/'+show._id
  useEffect(()=>{
    const controller=new AbortController()
    dialog.current.showModal()
    async function load(){
      try{
        const {data}=await axios.get(url,{signal:controller.signal,timeout:12000,headers:{Authorization:'Bearer '+await getToken()}})
        if(!data.success) throw Error()
        if(!controller.signal.aborted) setExpected(data.impact)
      }catch{if(!controller.signal.aborted) setError('Could not verify bookings. Close and try again.')}
    }
    load()
    return ()=>controller.abort()
  },[axios,getToken,url])
  async function submit(e){
    e.preventDefault()
    if(!expected || busy || error) return
    setBusy(true)
    try{
      const {data}=await axios.patch(url,{action,expected,version:show.__v??0,price:Number(price),
        time:time===localTime(show.showDateTime)?show.showDateTime:new Date(time).toISOString()},
        {timeout:20000,headers:{Authorization:'Bearer '+await getToken()}})
      if(!data.success) throw Error()
      toast.success(cancel?'Screening cancelled. Check Refunds for progress.':'Screening updated.')
      close()
    }catch(err){
      setError(err.response?.data?.message || 'Update unconfirmed. Close to refresh the screenings list.')
      setBusy(false)
    }
  }
  return <dialog ref={dialog} className="ops-review show-dialog" aria-label="Manage screening"
    onCancel={e=>{e.preventDefault();if(!busy) close()}}>
    <form onSubmit={submit}>
      <h2>{cancel?'Cancel screening?':'Edit screening'}</h2>
      <p>{show.movie?.title} · {new Date(show.showDateTime).toLocaleString()}</p>
      {!cancel && <>
        <label>Local showtime<input required type="datetime-local" value={time} onChange={e=>setTime(e.target.value)}/></label>
        <label>New ticket price (USD)<input required type="number" min="0.01" step="0.01" value={price} onChange={e=>setPrice(e.target.value)}/></label>
        <p>Existing tickets keep their price and seats. A time change emails paid booking owners.</p>
      </>}
      {expected?<><p>{expected.paid} paid bookings · {expected.seats} tickets · {expected.holds} unpaid checkouts</p>
        {cancel && <>
          <strong>{(expected.cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'})} to refund</strong>
          <p>Refunds include bundled snacks and exclude amounts already returned. Paid booking owners will receive an email.</p>
          <p>Tickets become invalid immediately. Open checkouts will close. Late payments will also be refunded. This cannot be undone.</p>
        </>}
      </>:!error && <p>Checking bookings…</p>}
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={busy} onClick={close}>{cancel?'Keep screening':'Close'}</button>
        <button disabled={busy || !expected || !!error}>{busy?'Saving…':cancel?'Confirm cancellation':'Save changes'}</button>
      </footer>
    </form>
  </dialog>
}
