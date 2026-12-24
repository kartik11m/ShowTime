import { useContext,useEffect,useState } from "react";
import { createContext } from "react";
import axios from "axios";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const AppContext = createContext();

export const AppProvider = ({children}) =>{

    const [isAdmin , setIsAdmin] = useState(false);
    const [catalogState, setCatalogState] = useState('loading');
    const [screenings,setScreenings] = useState([]);
    const [shows , setShows] = useState([]);
    const [favorites, setFavorites] = useState(null);

    const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;

    const {user} = useUser();
    const favoriteMovies = user && favorites?.owner === user.id ? favorites.movies : [];
    const {getToken} = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const fetchIsAdmin = async ()=>{
        try{
            const token = await getToken();
            const {data} = await axios.get('/api/admin/is-admin', {headers: {Authorization: `Bearer ${token}`}});
            setIsAdmin(data.isAdmin);

            if(!data.isAdmin && location.pathname.startsWith('/admin')){
                navigate('/');
                toast.error('You are not authorized to access admin dashboard');
            }
        }catch(error){
            console.error(error);
        }
    }

    const fetchShows = async ()=>{
        setCatalogState('loading');
        try{
            const {data} = await axios.get('/api/show/all', {timeout: 10000});
            if(data.success){
                setShows(data.shows);
                setScreenings(data.screenings || []);
                setCatalogState('ready');
            }else{
                setCatalogState('error');
            }
        }catch(error){
            setCatalogState('error');
            console.error(error);
        }
    }

    const fetchFavoriteMovies = async ()=>{
        try{
            const token = await getToken();
            const {data} = await axios.get('/api/user/favorites',{headers: {Authorization: `Bearer ${token}`}});
            if(data.success){
                setFavorites({owner:user.id, movies:data.movies});
            }else{
                toast.error(data.message);
            }
        }catch(error){
            console.error(error);
        }
    }

    useEffect(() => {
        fetchShows();
    },[])

    useEffect(()=>{
        if(location.pathname!=='/' && !location.pathname.startsWith('/night/')) return
        const controller=new AbortController()
        async function refresh(){
            if(document.hidden) return
            try {
                const {data}=await axios.get('/api/show/all',{signal:controller.signal,timeout:10000})
                if(data.success && !controller.signal.aborted){
                    setShows(data.shows)
                    setScreenings(data.screenings || [])
                    setCatalogState('ready')
                }
            } catch { /* Preserve the last lineup during temporary outages. */ }
        }
        const timer=setInterval(refresh,60000)
        document.addEventListener('visibilitychange',refresh)
        return ()=>{
            controller.abort()
            clearInterval(timer)
            document.removeEventListener('visibilitychange',refresh)
        }
    },[location.pathname])

    useEffect(()=>{
        if(user){
            fetchIsAdmin();
            fetchFavoriteMovies();
        }
    },[user])

    const value ={screenings,catalogState,fetchShows,axios,fetchIsAdmin,user,getToken,navigate,isAdmin,shows,favoriteMovies,fetchFavoriteMovies,image_base_url};
    return(
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    )
}

export const useAppContext = () => useContext(AppContext);
