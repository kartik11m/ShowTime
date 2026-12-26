import AdminNavbar from '../../components/admin/AdminNavbar'
import AdminSidebar from '../../components/admin/AdminSidebar'
import {Outlet,useLocation} from 'react-router-dom'
import './cinema.css'
import {useAppContext} from '../../context/AppContext'
import Loading from '../../components/Loading'
import './admin.css'

export default function Layout(){
  const {isAdmin}=useAppContext()
  const {pathname}=useLocation()
  if(!isAdmin) return <Loading/>
  return <div className="ops">
    <AdminNavbar/>
    <AdminSidebar/>
    <main className="admin-workspace" key={pathname}><Outlet/></main>
  </div>
}
