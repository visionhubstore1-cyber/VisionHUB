
import { Navigate, Outlet, useLocation } from "react-router";
import { useContext } from "react";
import authContext from "../Context/authContext";

function UserProtectedRoute() {
    const { user, loading } = useContext(authContext);
    const location = useLocation();

    if (loading) {
        return null;
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    return <Outlet />;
}

export default UserProtectedRoute;
