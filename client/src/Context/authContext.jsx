
import { createContext ,useState,useEffect,useCallback} from "react";
import { useLocation } from "react-router";
const authContext=createContext(null)
function AuthProvider({children}){
    const [user,setUser]=useState(null)
    const [loading,setloading]=useState(true)
    const location = useLocation();
     
    const fetchCurrentUser=useCallback(async()=>{
        setloading(true);
         try{
        const response= await fetch(
            'http://localhost:5000/api/auth/me',
            {
                method:"GET",
                credentials:"include"
            }
        )

        if(!response.ok){
            setUser(null)
            return null
        }
       const data= await response.json()
       setUser(data.user)
       return data.user
      }catch(error){
        console.log("faild to fetch user details")
        setUser(null)
        return null
      }finally{
        setloading(false)
      }
     
    },[])

    const logoutUser = async()=>{
        try{
        const response=await fetch(
            'http://localhost:5000/api/auth/logout',
            {
                method:"POST",
                credentials:'include'
            }
        )
        if(!response.ok) {
            throw new Error('logout faild')
        }
        setUser(null)
        return true
        }catch(error){
            console.error('logout faild',error)
            return false
        }
    }

        useEffect(() => {
            if (location.pathname.startsWith('/admin')) {
                setUser(null);
                setloading(false);
                return;
            }

            fetchCurrentUser();
        }, [location.pathname, fetchCurrentUser]);
        
    return(
        <>
        <authContext.Provider value={{user,setUser,loading,refreshUser:fetchCurrentUser,logoutUser}}>
            {children}
        </authContext.Provider>
        </>
    )
  
}
export {AuthProvider};
export default authContext