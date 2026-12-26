import React from 'react'
import Navbar from './components/Navbar'
import {SocialPulse} from './components/SocialPulse'
const Friends=React.lazy(()=>import('./pages/Friends'))
import { Routes,Route, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import MovieDetails from './pages/MovieDetails'
import Movies from './pages/Movies'
import Showtimes from './pages/Showtimes'
import Compare from './pages/Compare'
import SeatLayout from './pages/SeatLayout'
import CheckTicket from './pages/CheckTicket'
import MyBookings from './pages/MyBookings'
import Favourite from './pages/Favourite'
import {Toaster} from 'react-hot-toast'
import Footer from './components/Footer'
import Layout from './pages/admin/Layout'
import ListShows from './pages/admin/ListShows'
import Dashboard from './pages/admin/Dashboard'
import AddShows from './pages/admin/AddShows'
import ListBookings from './pages/admin/ListBookings'
import { useAppContext } from './context/AppContext.jsx'
import { SignIn } from '@clerk/clerk-react'
import Loading from './components/Loading.jsx'
import './motion.css'


const MovieNight = React.lazy(() => import('./pages/MovieNight'))
const Snacks = React.lazy(() => import('./pages/Snacks'))
const Explore = React.lazy(() => import('./pages/Explore'))

const App = () => {

const {pathname,state} = useLocation();
const isAdminRoute = pathname.startsWith('/admin');

const {user} = useAppContext();

  if (pathname === '/explore' || pathname === '/explore/') return (
    <React.Suspense fallback={<Loading/>}><Explore/></React.Suspense>
  )
  return (
    <>
    <Toaster/>
      {!isAdminRoute && !state?.movie && !state?.lobby &&
        <div key={pathname} className="screen-aperture" aria-hidden="true"/>}
      {!isAdminRoute && <Navbar/>}
      {user&&!isAdminRoute&&<SocialPulse key={user.id}/>}
      <Routes>
        <Route path="/friends" element={user?<React.Suspense fallback={<Loading/>}><Friends key={user.id}/></React.Suspense>:<div className="pt-32 flex justify-center"><SignIn routing="hash"/></div>}/>
        <Route path='/' element={<Home/>}/>
        <Route path='/movies' element={<Movies/>}/>
        <Route path='/snacks' element={<React.Suspense fallback={<Loading/>}><Snacks/></React.Suspense>}/>
        <Route path='/night/:id?' element={<React.Suspense fallback={<Loading/>}><MovieNight/></React.Suspense>}/>
        <Route path='/watch/:id?' element={<React.Suspense fallback={<Loading/>}><MovieNight watch/></React.Suspense>}/>
        <Route path='/showtimes' element={<Showtimes/>}/>
        <Route path='/compare' element={<Compare/>}/>
        <Route path='/preview/:id/auditorium' element={<SeatLayout preview/>}/>
        <Route path='/preview/:id' element={<MovieDetails preview/>}/>
        <Route path='/movies/:id' element={<MovieDetails/>}/>
        <Route path='/movies/:id/:date' element={<SeatLayout/>}/>
        <Route path='/ticket-check' element={<CheckTicket/>}/>
        <Route path='/preview/:id/ticket' element={<MyBookings preview/>}/>
        <Route path='/my-bookings' element={<MyBookings/>}/>
        <Route path='/loading/:nextUrl' element={<Loading/>}/>
        <Route path='/favourite' element={<Favourite/>}/>
        <Route path='/admin/*' element={user ? <Layout/> :(
          <div className='min-h-screen flex justify-center items-center'>
            <SignIn fallbackRedirectUrl={pathname==='/admin/snacks'?location.href:'/admin'}/>
          </div>
        )}>
          <Route index element={<Dashboard/>}/>
          <Route path='snacks' element={<React.Suspense fallback={<Loading/>}><Snacks staff/></React.Suspense>}/>
          <Route path='add-shows' element={<AddShows/>}/>
          <Route path='list-shows' element={<ListShows/>}/>
          <Route path='list-bookings' element={<ListBookings/>}/>
          <Route path='refunds' element={<Dashboard key="refunds" page="refunds"/>}/>
          <Route path='collections' element={<Dashboard key="collections" page="collections"/>}/>
        </Route>
      </Routes>
      {!isAdminRoute && <Footer/>}
    </>
  )
}

export default App
