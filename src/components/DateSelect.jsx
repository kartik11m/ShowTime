import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function DateSelect({ dateTime, id }) {
  const dates = Object.keys(dateTime).filter(date => dateTime[date].length).sort()
  const [selected, setSelected] = useState(dates[0])
  if (!dates.length) return <p>No upcoming screenings for this film.</p>
  const count = dateTime[selected].length
  return <>
    <div className="date-strip" role="group" aria-label="Screening date">
      {dates.map(date => {
        const day = new Date(date + 'T00:00:00')
        return <button key={date} aria-pressed={selected === date} onClick={() => setSelected(date)}>
          {day.toLocaleDateString('en-US',{weekday:'short'})}
          <b>{day.getDate()}</b>
          {day.toLocaleDateString('en-US',{month:'short'})}
        </button>
      })}
    </div>
    <div className="date-next">
      <span aria-live="polite">{count} {count === 1 ? 'show' : 'shows'} available</span>
      <Link className="ticket-link" to={'/movies/' + id + '/' + selected}
        onClick={() => window.scrollTo({top:0,behavior:'instant'})}>Choose showtime <ArrowRight size={18}/></Link>
    </div>
  </>
}
