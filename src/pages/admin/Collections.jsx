import {useState} from 'react'
import {Trophy,Search,Film} from 'lucide-react'
import {RefreshCw,ChevronLeft,ChevronRight,Columns2,FileDown,FileSpreadsheet} from 'lucide-react'
import toast from 'react-hot-toast'
import {dateKey,rangeFor,filterFilms} from './collectionPeriod'
import {artwork,fallbackImage} from '../../lib/artwork'
import './collections.css'

const labels={net:'Net revenue',gross:'Total collection',tickets:'Tickets sold',refunds:'Refunds',pending:'Outstanding'}
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const format=(key,n)=>key==='tickets'?n.toLocaleString():currency.format(n/100)
const showDate=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})

function Bar({value,peak}){
  return <span className="collection-track" aria-hidden="true"><i style={{width:(peak?100*value/peak:0)+'%'}}/></span>
}

function Breakdown({film,metric,rows,select}){
  const peak=Math.max(0,...film.shows.map(s=>s[metric]))
  const index=rows.indexOf(film)
  const total=rows.reduce((sum,row)=>sum+row[metric],0)
  const share=total?film[metric]/total*100:0
  function move(step){
    const next=(index+step+rows.length)%rows.length
    select(rows[next].id)
    const list=document.querySelector('.collection-ranks')
    const button=list.children[next]
    list.scrollTop+=button.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-button.offsetHeight)/2
  }
  return <section className="collection-detail">
    <div className="film-scene">
      <img className="scene-art" key={film.id} src={artwork(film.backdrop || film.poster,'w780')} alt="" onError={fallbackImage}/>
      <div className="scene-controls">
        <span><Film size={14}/> SPOTLIGHT / {index+1} OF {rows.length}</span>
        {rows.length>1 && <>
          <button aria-label="Previous movie" onClick={()=>move(-1)}><ChevronLeft size={18}/></button>
          <button aria-label="Next movie" onClick={()=>move(1)}><ChevronRight size={18}/></button>
        </>}
      </div>
      <div className="scene-title" key={'title'+film.id}>
        <img src={artwork(film.poster,'w185')} alt="" onError={fallbackImage}/>
        <div><h2>{film.title}</h2><small>{film.tickets} tickets sold · {film.shows.length} {film.shows.length===1?'screening':'screenings'}</small></div>
      </div>
    </div>
    <div className="scene-total" aria-live="polite">
      <div><small>{labels[metric]}</small><strong key={film.id+metric}>{format(metric,film[metric])}</strong></div>
      <div className="scene-ring" title="Share of filtered total">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="36"/>
          <circle cx="40" cy="40" r="36" pathLength="100" strokeDasharray="100" strokeDashoffset={100-share}/>
        </svg>
        <b>{total?Number(share.toFixed(1))+'%':'—'}</b><span>Share</span>
      </div>
    </div>
    <div className="collection-scroll" tabIndex={0} aria-label="Screening breakdown">
      {!film.shows.length && <p>No bookings in this period.</p>}
      {film.shows.map(show=><div className="collection-line" key={show.id}>
        <span>{showDate(show.time)}</span><b>{format(metric,show[metric])}</b>
        <Bar value={show[metric]} peak={peak}/>
      </div>)}
    </div>
  </section>
}

function Comparison({films,pair,setPair,metric,setMetric}){
  const sides=pair.map(id=>films.find(f=>f.id===id))
  if(!sides.every(Boolean)) return <button onClick={()=>setPair(null)}>Return to rankings</button>
  const gap=Math.abs(sides[0][metric]-sides[1][metric])
  const higher=sides[0][metric]>sides[1][metric]?sides[0]:sides[1]
  return <section className="duel" aria-label="Movie comparison">
    <div className="duel-films">
      {sides.map((film,i)=><div className="duel-film" key={i}>
        <img className="duel-haze" alt="" src={artwork(film.poster,'w342')} onError={fallbackImage}/>
        <img className="duel-poster" key={film.id} alt="" src={artwork(film.poster,'w185')} onError={fallbackImage}/>
        <div>
          <select aria-label={i?'Second movie':'First movie'} value={film.id}
            onChange={e=>setPair(pair.map((id,j)=>j===i?e.target.value:id))}>
            {films.map(f=><option key={f.id} value={f.id} disabled={f.id===pair[1-i]}>{f.title}</option>)}
          </select>
          <small>{labels[metric]}</small>
          <strong key={metric+film.id}>{format(metric,film[metric])}</strong>
        </div>
      </div>)}
      <b aria-hidden="true">VS</b>
    </div>
    <p aria-live="polite">{gap?higher.title+' · '+format(metric,gap)+(metric==='tickets'?(gap===1?' more ticket sold':' more tickets sold'):' more in '+labels[metric].toLowerCase()):'Equal '+labels[metric].toLowerCase()}</p>
    {Object.entries(labels).map(([key,label])=>{
      const peak=Math.max(...sides.map(f=>f[key]))
      const bar=i=><span><b>{format(key,sides[i][key])}</b><Bar value={sides[i][key]} peak={peak}/></span>
      return <button className="duel-row" key={key} aria-pressed={key===metric} onClick={()=>setMetric(key)}>
        {bar(0)}<span>{label}</span>{bar(1)}
      </button>
    })}
  </section>
}

export default function Collections({films,error,updated,reload}){
  const [metric,setMetric]=useState('net')
  const [selected,select]=useState(null)
  const [query,setQuery]=useState('')
  const [period,setPeriod]=useState('All time')
  const [anchor,setAnchor]=useState('')
  const [pair,setPair]=useState(null)
  const [exporting,setExporting]=useState('')
  const today=dateKey(updated || new Date())
  const range=rangeFor(period,anchor || today)
  const catalog=period==='All time'?films || []:filterFilms(films || [],range)
  const rows=catalog.filter(f=>pair || f.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>b[metric]-a[metric] || a.title.localeCompare(b.title))
  const film=rows.find(f=>f.id===selected) || rows[0]
  const totals=Object.fromEntries(Object.keys(labels).map(k=>[k,rows.reduce((sum,f)=>sum+f[k],0)]))
  const reportRows=pair?pair.map(id=>catalog.find(f=>f.id===id)):rows
  async function download(type){
    setExporting(type)
    try{
      const {exportReport}=await import('./collectionExport')
      await exportReport(type,{
        films:reportRows,comparison:!!pair,metric,labels,updated,
        search:pair?'':query.trim(),
        period:period==='All time'?period:period+' · '+range.from+' to '+range.to
      })
    }catch{
      toast.error('Download failed. Please try again.')
    }finally{setExporting('')}
  }
  function toggleComparison(){
    if(pair) return setPair(null)
    const first=film || catalog[0]
    const second=rows.find(f=>f!==first) || catalog.find(f=>f!==first)
    setPair([first.id,second.id])
  }
  return <>
    <div className="ops-heading collection-heading"><h1>Movie collections</h1>
      {films && <div className="report-downloads">
        {['PDF','Excel'].map(type=><button key={type} disabled={!!exporting || !reportRows.length || reportRows.includes(undefined)}
          onClick={()=>download(type)} title={'Export '+(pair?'comparison':'collections')+' as '+type}>
          {type==='PDF'?<FileDown size={16}/>:<FileSpreadsheet size={16}/>}
          {exporting===type?'Preparing…':type}
        </button>)}
      </div>}
      <button onClick={reload} aria-label="Refresh collections"><RefreshCw size={17}/></button>
    </div>
    {error && <p role="alert">Couldn’t update collections. Refresh to retry.</p>}
    {!films && !error && <p role="status">Loading collections…</p>}
    {films && <>
      <div className="period-tools">
        <div>{['All time','Daily','Weekly','Monthly'].map(p=><button key={p} aria-pressed={period===p}
          onClick={()=>{setPeriod(p);if(p==='All time') setAnchor('')}}>{p}</button>)}</div>
        {period!=='All time' && <div>
          <button aria-label="Previous period" onClick={()=>setAnchor(rangeFor(period,range.from,-1).from)}><ChevronLeft size={16}/></button>
          <label>{range.label}<input type="date" aria-label="Booking date" value={anchor || today} max={today}
            onClick={e=>e.currentTarget.showPicker?.()} onChange={e=>setAnchor(e.target.value>today?'':e.target.value)}/></label>
          <button aria-label="Next period" disabled={range.to>=today} onClick={()=>setAnchor(rangeFor(period,range.from,1).from)}><ChevronRight size={16}/></button>
          {anchor && <button onClick={()=>setAnchor('')}>Today</button>}
        </div>}
        {films.length>1 && <button className="compare-toggle" aria-pressed={!!pair}
          onClick={toggleComparison}>
          <Columns2 size={16}/>{pair?'Back to rankings':'Compare movies'}</button>}
      </div>
      {pair && <div className="ops-tools">Updated {updated?.toLocaleTimeString()}</div>}
      {!pair && <div className="collection-tabs" aria-label="Rank movies by">
        {Object.entries(labels).map(([key,label])=><button key={key} aria-label={label} aria-pressed={metric===key} onClick={()=>setMetric(key)}>
          {label}<b key={totals[key]}>{format(key,totals[key])}</b>
        </button>)}
      </div>}
      {!pair && <div className="ops-tools chart-tools">
        <label><Search size={16}/><input aria-label="Search movies" type="search" value={query} placeholder="Search movies" onChange={e=>setQuery(e.target.value)}/></label>
        <span className={error?'':'sales-live'}>{period==='All time'?'All time':'By booking date'} · {rows.length} movies · Updated {updated?.toLocaleTimeString()}</span>
      </div>}
      {period!=='All time' && !catalog.some(f=>f.shows.length) && <p className="mb-4">No paid bookings for {range.label}.</p>}
      {film?<>{pair?<Comparison films={catalog} pair={pair} setPair={setPair} metric={metric} setMetric={setMetric}/>:<div className="collection-charts">
        <section>
          <h2 className="rank-heading"><Trophy size={21}/>Box office rankings</h2>
          <small>Ranked by {labels[metric].toLowerCase()} · Select a movie to explore</small>
          <div className="collection-scroll collection-ranks">
            {rows.map((row,i)=><button key={row.id} className="collection-line" aria-pressed={film.id===row.id} onClick={()=>select(row.id)}>
              <em>{String(i+1).padStart(2,'0')}</em>
              <img loading="lazy" src={artwork(row.poster,'w185')} alt="" onError={fallbackImage}/>
              <span>{row.title}</span><b>{format(metric,row[metric])}</b>
              <Bar value={row[metric]} peak={rows[0][metric]}/>
            </button>)}
          </div>
        </section>
        <Breakdown film={film} metric={metric} rows={rows} select={select}/>
      </div>}
      <div className="ops-tools"><h2>Collection details</h2><span>USD · {rows.length} movies</span></div>
      <div className="ops-table">
        <table><thead><tr><th>Movie</th>{Object.values(labels).map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(row=><tr key={row.id}>
            <td><div className="ops-film"><img loading="lazy" src={artwork(row.poster,'w185')} alt="" onError={fallbackImage}/>{row.title}</div></td>
            {Object.keys(labels).map(key=><td key={key} className={key==='net'?'text-emerald-300':''}>{format(key,row[key])}</td>)}
          </tr>)}</tbody>
          <tfoot><tr><td>{!pair && query.trim()?'Matching movies':'All movies'}</td>{Object.keys(labels).map(key=>
            <td key={key}>{format(key,rows.reduce((sum,row)=>sum+row[key],0))}</td>)}</tr></tfoot>
        </table>
      </div>
      <p className="text-sm text-gray-400 mt-4">Total collection includes snacks purchased with tickets. Net revenue deducts completed and outstanding refunds. Ticket counts exclude cancelled seats.</p>
      </>:<p>{films.length?'No matching movies.':'No screenings yet.'}</p>}
    </>}
  </>
}



