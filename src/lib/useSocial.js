import {useCallback} from 'react'
import {useAppContext} from '../context/AppContext'

export function useSocial(){
 const {axios,getToken}=useAppContext()
 return useCallback(async body=>{
   const {data}=await axios.post('/api/social',body,{headers:{Authorization:'Bearer '+await getToken()}})
   return data
 },[axios,getToken])
}
