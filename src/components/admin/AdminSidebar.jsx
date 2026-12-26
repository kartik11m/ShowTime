import {createElement} from 'react'
import {NavLink} from 'react-router-dom'
import {LayoutDashboard,CalendarPlus,CalendarDays,Ticket,Popcorn,ReceiptText,ChartColumn} from 'lucide-react'

const pages=[
  ['','Overview',LayoutDashboard],
  ['/collections','Collections',ChartColumn],
  ['/list-shows','Screenings',CalendarDays],
  ['/add-shows','Add shows',CalendarPlus],
  ['/list-bookings','Bookings',Ticket],
  ['/refunds','Refunds',ReceiptText],
  ['/snacks','Snack orders',Popcorn]
]
export default function AdminSidebar(){
  return <nav className="ops-nav" aria-label="Administration">
    {pages.map(([path,name,Icon])=><NavLink key={name} to={'/admin'+path} end>
      {createElement(Icon,{size:19})}{name}
    </NavLink>)}
  </nav>
}

