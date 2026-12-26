import { useCallback, useEffect, useState } from 'react'

import Loading from '../../components/Loading';
import Marquee from './Marquee'
import {artwork,fallbackImage} from '../../lib/artwork'
import { CheckIcon, DeleteIcon, StarIcon } from 'lucide-react';
import { kConverter } from '../../lib/kCoverter';
import { useAppContext } from '../../context/AppContext';
import {toast} from "react-hot-toast"

const AddShows = () => {

  const {axios, getToken, user} = useAppContext();
  const [search,setSearch]=useState('')

  const currency = import.meta.env.VITE_CURRENCY
  const [nowPlayingMovies , setNowPlayingMovies] = useState([]);
  const [selectedMovies , setSelectedMovies] = useState(null);
  const [dateTimeSelection , setDateTimeSelection] = useState({});
  const [dateTimeInput , setDateTimeInput] = useState("");
  const [showPrice , setShowPrice] = useState("");
  const [addingShow , setAddingShow] = useState(false);

  const [failed,setFailed] = useState(false)
  const [saved,setSaved] = useState(false)
  const fetchNowPlayingMovies = useCallback(async () =>{
    try {
        setFailed(false)
        const {data} = await axios.get('/api/show/now-playing',{
          timeout: 15000, headers: {Authorization: `Bearer ${await getToken()}`}
        })
        if(data.success){
            setSaved(Boolean(data.saved))
            setNowPlayingMovies(data.movies);
            setFailed(!data.movies.length);
          } else {
            setFailed(true);
          }
    } catch {
      setFailed(true);
    }
  },[axios,getToken])

  const handleDateTimeAdd = () =>{
    if(!dateTimeInput || new Date(dateTimeInput)<=new Date()) return toast.error("Choose a future showtime");
    const [date , time] = dateTimeInput.split("T");
    if(!date || !time) return;

    setDateTimeSelection((prev) =>{
      const times = prev[date] || [];
      if(!times.includes(time)){
        return {...prev , [date]: [...times , time]};
      }
      return prev;
    })
  };

  const handleRemoveTime = (date , time) =>{
    setDateTimeSelection((prev) =>{
      const filteredTimes = prev[date].filter((t) => t!== time);
      if(filteredTimes.length === 0){
        const {[date]: _, ...rest} = prev;
        return rest;
      }
      return{
        ...prev,
        [date]: filteredTimes,
      }
    })
  }

  const handleSubmit = async ()=>{
    try {
        

        if(!selectedMovies || Object.keys(dateTimeSelection).length === 0 || !(Number(showPrice)>0)){
          return toast('Missing required fields');
        }

        setAddingShow(true);
        const showsInput = Object.entries(dateTimeSelection).map(([date,time]) =>({date,time}));

        const payload = {
          movieId : selectedMovies,
          showsInput,
          showPrice: Number(showPrice),
        }

        const {data} = await axios.post('/api/show/add', payload, {headers: {Authorization:`Bearer ${await getToken()}`}});
        if(data.success){
            toast.success(data.message);
            setSelectedMovies(null);
            setDateTimeSelection({});
            setShowPrice("");
        }else{
            toast.error(data.message);
          }
    } catch (error) {
            console.error("Submissoin error:", error)
            toast.error('An error occured. Please try again.')
    }
    setAddingShow(false);
  }

  useEffect(() =>{
    if(user){
      fetchNowPlayingMovies();
    }
  },[user,fetchNowPlayingMovies]);

  const selected=nowPlayingMovies.find(m=>m.id===selectedMovies)
  const matches=nowPlayingMovies.filter(m=>m.title.toLowerCase().includes(search.trim().toLowerCase()))
  const count=Object.values(dateTimeSelection).flat().length
  return nowPlayingMovies.length > 0 ? (
    <>
      <Marquee title="Add shows" kind="schedule" films={selected?[selected]:matches}
        caption={selected?selected.title+' · '+count+' showtimes':'Choose a film, set the price and schedule your screenings.'}/>
      <div className="ops-tools">
        <h2>{saved?'Saved movies · Live catalog unavailable':'Now playing'}</h2>
        <input type="search" placeholder="Find a film" aria-label="Find a film" value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>
      <div className="ops-posters overflow-x-auto pb-4">
        {!matches.length && <p>No matching movies.</p>}
        <div className="group flex flex-wrap gap-4 mt-4 w-max">
          {matches.map((movie) =>(
            <button aria-pressed={selectedMovies===movie.id} key={movie.id} className={`relative max-w-40 cursor-pointer
              group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300`} onClick={() => setSelectedMovies(movie.id)}>
                <div className='relative rounded-lg overflow-hidden'>
                  <img src={artwork(movie.poster_path,'w342')} onError={fallbackImage} alt="" className='w-full object-cover brightness-90'/>
                  <div className="text-sm flex items-center justify-between
                  p-2 bg-black/70 w-full absolute bottom-0 left-0">
                    <p className="flex items-center gap-1 text-gray-400">
                      <StarIcon className='w-4 h-4 text-primary fill-primary'/>
                      {Number(movie.vote_average || 0).toFixed(1)}
                    </p>
                    {movie.vote_count!=null && <p className="text-gray-300">{kConverter(movie.vote_count)} Votes</p>}
                  </div>
                </div>
                {selectedMovies === movie.id && (
                  <div className='absolute top-2 right-2 flex items-center
                  justify-center bg-primary h-6 w-6 rounded'>
                    <CheckIcon className='w-4 h-4 text-white' strokeWidth={2.5}/>
                  </div>
                )}
                <p className="font-medium truncate">{movie.title}</p>
                <p className="text-gray-400 text-sm">{movie.release_date}</p>
              </button>
          ))}
        </div>
      </div>

      <section className="ops-schedule">
      <h2>{selected?.title || 'Screening details'}</h2>
      <div className="ops-fields">
      <div className="mt-8">
          <label htmlFor="ops-price" className="block text-sm font-medium mb-2">Ticket price</label>
          <div className="inline-flex items-center gap-2 border border-gray-600
          px-3 py-2 rounded-md">
            <p className="text-gray-400 text-sm">{currency}</p>
            <input id="ops-price" min={0} type='number' value={showPrice} onChange={(e) => setShowPrice(e.target.value)}
            placeholder='0.00' className='outline-none'/>
          </div>
      </div>

      {/* Date and Time selection */}
      <div className="mt-6">
          <label htmlFor="ops-time" className="block text-sm font-medium mb-2">Date and time</label>
          <div className="inline-flex items-center gap-2 border border-gray-600
          p-1 pl-3 rounded-lg">
            <input id="ops-time" type='datetime-local' value={dateTimeInput} onChange={(e) => setDateTimeInput(e.target.value)}
            className='outline-none rounded-md'/>
            <button onClick={handleDateTimeAdd} className="bg-primary/80 text-white px-3 py-2 text-sm rounded-lg
            hover:bg-primary cursor-pointer">Add Time</button>
          </div>
      </div>

      </div>
      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2">Selected showtimes</h2>
          <ul className="space-y-3">
            {Object.entries(dateTimeSelection).map(([date,times]) =>(
              <li key={date}>
                <div className="font-medium">{date}</div>
                <div className="flex flex-wrap gap-2 mt-1 text-sm">
                  {times.map((time) =>(
                    <button key={time} aria-label={'Remove '+date+' '+time} onClick={()=>handleRemoveTime(date,time)} className="border border-primary px-2 py-1 flex items-center rounded">
                      <span>{time}</span>
                      <DeleteIcon
                      width={15} className='ml-2 text-red-500 
                      hover:text-red-700 cursor-pointer'/>
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button onClick={handleSubmit} disabled={addingShow} className="bg-primary text-white px-8 py-2 mt-6 rounded 
      hover:bg-primary/90 transition-all cursor-pointer">{addingShow ? 'Saving…' : count>1?'Add '+count+' shows':'Add show'}</button>
      </section>
      
    </>
  ) : failed ? <button onClick={fetchNowPlayingMovies}>No movies available. Try again ↻</button> : <Loading/>
}

export default AddShows

