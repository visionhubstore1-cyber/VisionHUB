import { Navigate, Outlet } from "react-router";
import { useContext } from "react";
import  authContext from "../Context/authContext";

const GuestRoute = () => {
  const { user ,loading} = useContext(authContext);

  if(loading){
    return null;
  }

  if (user) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
};

export default GuestRoute;