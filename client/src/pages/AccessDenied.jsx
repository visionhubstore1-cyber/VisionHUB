
import { Link } from "react-router";
import "./PageNotFound.css";

function AccessDenied() {
    return (
        <main className="access-denied-page">
            <div className="access-denied-content">
                <div className="access-denied-icon">
                    <span>!</span>
                </div>

                <h1 className="error-background">403</h1>

                <div className="page-not-found-content">
                    <h2>Access Denied</h2>

                    <p>
                        Sorry, you don't have permission to access this page.
                        Please login with an administrator account to continue.
                    </p>

                    <Link
                        to="/admin/login"
                        className="back-home-button"
                    >
                        Go to Admin Login
                    </Link>
                </div>
            </div>
        </main>
    );
}

export default AccessDenied;
