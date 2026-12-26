import {Link} from 'react-router-dom'
import {UserButton} from '@clerk/clerk-react'
import {Clapperboard,ArrowUpRight} from 'lucide-react'

export default function AdminNavbar(){
  return <header className="ops-top">
    <Link className="brand" to="/admin"><Clapperboard/>Show<span>Time</span></Link>
    <Link to="/">View cinema <ArrowUpRight size={16}/></Link>
    <UserButton/>
  </header>
}
