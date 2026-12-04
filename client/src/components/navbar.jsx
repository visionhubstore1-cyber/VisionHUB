
import { Link } from 'react-router';
import { useContext, useEffect } from 'react';
import "./navbar.css";
import cartContext from "../Context/cartContext";
import authContext from '../Context/authContext';

function Navbar() {
    const { cartCount, wishlistCount, setWishlistCount } = useContext(cartContext);
    const { user } = useContext(authContext);

    useEffect(() => {
        const fetchWishlistCount = async () => {
            if (!user) {
                setWishlistCount(0);
                return;
            }

            try {
                const response = await fetch(
                    "http://localhost:5000/api/wishlist",
                    {
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (response.ok) {
                    setWishlistCount(data.wishlist?.products?.length || 0);
                }
            } catch (error) {
                console.log(error);
            }
        };

        fetchWishlistCount();
    }, [user, setWishlistCount]);

    const initials =
        user?.name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase() || '';

    return (
        <header className="home-header">
            <Link className="home-brand" to="/home">
                VisionHUB
            </Link>



            <nav className="home-nav" aria-label="Main navigation">
                <Link to="/products">Products</Link>
                <Link to="/profile/my-orders">My Orders</Link>

                <Link to="/wishlist" className="home-wishlist">
                    ♡ Wishlist <span>{wishlistCount}</span>
                </Link>

                <Link to="/cart" className="home-cart">
                    ♧ Cart <span>{cartCount}</span>
                </Link>
                
                {user ? (
                    <Link to="/profile" className="home-user">
                        
                        {user.profileImage ? (
                            <img
                                className="home-avatar-image"
                                src={user.profileImage}              
                                alt={`${user.name} profile`}
                                onError={(e) => console.log('Image error:', e.currentTarget.src)}
                                onLoad={() => console.log('Profile image loaded')}
                            />
                        ) : (
                            <span className="home-avatar">{initials}</span>
                        )}
                        {user.name}
                    </Link>
                ) : (
                    <div className="navbar-auth-links">
                        <Link to="/login">Sign in</Link>
                        <Link to="/register">Sign up</Link>
                    </div>
                )}
            </nav>
        </header>
    );
}

export default Navbar;
