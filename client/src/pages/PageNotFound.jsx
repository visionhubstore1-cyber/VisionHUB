
import { Link, useLocation } from "react-router";
import Navbar from "../components/navbar";
import AdminNavbar from "../components/AdminNavbar";
import AdminHeader from "../components/AdminHeader";
import "./PageNotFound.css";

function PageNotFound() {
    const location = useLocation();

    const isAdminRoute = location.pathname.startsWith("/admin");

    if (isAdminRoute) {
        return (
            <div className="admin-layout">
              

                <div className="admin-main">
                    <AdminHeader />

                    <main className="admin-dashboard-content page-not-found-admin">
                        <h1 className="error-background">404</h1>

                        <div className="page-not-found-content">
                            <h2>Page Not Found</h2>

                            <p>
                                Sorry, the admin page you are looking for
                                doesn't exist or may have been moved.
                            </p>

                            <Link
                                to="/admin/dashboard"
                                className="back-home-button"
                            >
                                Back to Dashboard
                            </Link>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="page-not-found">
            <Navbar />

            <h1 className="error-background">404</h1>

            <div className="page-not-found-content">
                <h2>Page Not Found</h2>

                <p>
                    Sorry, the page you are looking for
                    doesn't exist or may have been moved.
                </p>

                <Link to="/home" className="back-home-button">
                    Back to Home
                </Link>
            </div>
        </div>
    );
}

export default PageNotFound;
