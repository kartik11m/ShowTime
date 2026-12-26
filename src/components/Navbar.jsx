import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, TicketPlus, X, Clapperboard } from 'lucide-react'
import { UserButton, useClerk } from '@clerk/clerk-react'
import { useAppContext } from '../context/AppContext'

export default function Navbar() {
  const [open,setOpen] = useState(false)
  const [solid,setSolid] = useState(false)
  const { user, favoriteMovies } = useAppContext()
  const { openSignIn } = useClerk()
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const menu=useRef(null)
  useLayoutEffect(()=>{
    const nav=menu.current
    const active=nav.querySelector('[aria-current]')
    function align(){
      if(!active || !nav.offsetWidth) return
      nav.style.setProperty('--tab-x',active.offsetLeft+'px')
      nav.style.setProperty('--tab-width',active.offsetWidth+'px')
    }
    align()
    const observer=new ResizeObserver(align)
    observer.observe(nav)
    return ()=>observer.disconnect()
  },[pathname,hash,open,user,favoriteMovies.length])
  useEffect(() => {
    const update = () => setSolid(window.scrollY > 36)
    update()
    window.addEventListener('scroll',update)
    return () => window.removeEventListener('scroll',update)
  }, [])
  function close() {
    setOpen(false)
    window.scrollTo({top:0,behavior:'instant'})
  }
  return <header className={'marquee ' + (solid || open || pathname !== '/' ? 'solid' : '')}
    onKeyDown={e => {if(e.key === 'Escape') setOpen(false)}}>
    <Link className="brand" to="/" onClick={close}><Clapperboard/>Show<span>Time</span></Link>
    <nav ref={menu} className={open ? 'expanded' : ''}>
      <Link to="/" aria-current={pathname === '/' && !hash ? 'page' : undefined} onClick={close}>Home</Link>
      <NavLink className="explore-entry" to="/explore" onClick={close}>Explore</NavLink>
      <NavLink to="/movies"  onClick={close}>Movies</NavLink>
      <NavLink to="/showtimes" onClick={close}>Showtimes</NavLink>
      <NavLink to="/snacks" onClick={close}>Snacks</NavLink>
      <NavLink to="/night" onClick={close}>Movie night</NavLink>
      <NavLink to="/friends" onClick={close}>Friends</NavLink>
      {user && <NavLink to="/my-bookings" onClick={close}>Tickets</NavLink>}
      {favoriteMovies.length > 0 && <NavLink to="/favourite" onClick={close}>Favorites</NavLink>}
    </nav>
    {user ? <UserButton><UserButton.MenuItems>
      <UserButton.Action label="My Bookings" labelIcon={<TicketPlus size={15}/>} onClick={() => navigate('/my-bookings')}/>
    </UserButton.MenuItems></UserButton> :
      <button className="login" onClick={() => openSignIn()}>Sign in</button>}
    <button className="toggle" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? <X/> : <Menu/>}
    </button>
  </header>
}
