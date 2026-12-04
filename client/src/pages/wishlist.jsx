
import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router";
import Navbar from "../components/navbar";
import cartContext from "../Context/cartContext";
import "../pages/wishlist.css";

function Wishlist() {
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const {
        removeFromWishlist,
        fetchWishlist,
        wishlistProducts
    } = useContext(cartContext);

    const navigate = useNavigate();

    useEffect(() => {
        const loadWishlist = async () => {
            await fetchWishlist();
            setLoading(false);
        };

        loadWishlist();
    }, []);

    const showMessage = (text) => {
        setMessage(text);

        setTimeout(() => {
            setMessage("");
        }, 3000);
    };

    const handleRemove = async (e, productId) => {
        e.stopPropagation();

        const data = await removeFromWishlist(productId);

        if (data.message === "Product removed from wishlist") {
            showMessage(data.message);
        } else {
            setError(data.message || "Failed to remove product");
        }
    };

    return (
        <div className="wishlist-page">
            <Navbar />

            <div className="wishlist-container">
                <h2>My Wishlist</h2>

                {message && (
                    <div className="wishlist-success-message">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="wishlist-error-message">
                        {error}
                    </div>
                )}

                {loading ? (
                    <p>Loading wishlist...</p>
                ) : wishlistProducts.length === 0 ? (
                    <p>Your wishlist is empty</p>
                ) : (
                    <div className="wishlist-grid">
                        {wishlistProducts.map((product) => {
                            const activeVariants = product.variants.filter(
                                (variant) =>
                                    variant.isActive && variant.stock > 0
                            );

                            const lowestVariant = activeVariants.length > 0
                                ? activeVariants.reduce((lowest, current) =>
                                    current.price < lowest.price
                                        ? current
                                        : lowest
                                )
                                : null;

                            return (
                                <div
                                    className="wishlist-card"
                                    key={product._id}
                                    onClick={() => navigate(`/product/${product._id}`)}
                                >
                                    <img
                                        src={`http://localhost:5000/${product.images[0]}`}
                                        alt={product.name}
                                        className="wishlist-image"
                                    />

                                    <div className="wishlist-details">
                                        <h3>{product.name}</h3>

                                        {lowestVariant ? (
                                            <p>₹{lowestVariant.price}</p>
                                        ) : (
                                            <p>Out of Stock</p>
                                        )}

                                        <button
                                            type="button"
                                            onClick={(e) =>
                                                handleRemove(e, product._id)
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Wishlist;
