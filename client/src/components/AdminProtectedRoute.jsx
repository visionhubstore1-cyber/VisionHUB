
import { Navigate, Outlet } from "react-router";
import { useEffect, useState } from "react";

const AdminProtectedRoute = () => {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const response = await fetch(
                    "http://localhost:5000/api/auth/admin/me",
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                if (response.ok) {
                    const data = await response.json();
                    setAdmin(data.admin);
                }
            } catch (error) {
                console.log("Failed to verify admin access");
            } finally {
                setLoading(false);
            }
        };

        checkAdmin();
    }, []);

    if (loading) {
        return null;
    }

    if (!admin) {
        return <Navigate to="/access-denied" replace />;
    }

    return <Outlet />;
};

export default AdminProtectedRoute;
