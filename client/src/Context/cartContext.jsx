
import { createContext, useState, useEffect, useContext } from "react";
import authContext from "../Context/authContext";

const cartContext = createContext(null);

function CartProvider({ children }) {
    const { user } = useContext(authContext);

    const [cartCount, setCartCount] = useState(0);
    const [wishlistCount, setWishlistCount] = useState(0);
    const [wishlistProducts, setWishlistProducts] = useState([]);

    const fetchCart = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/cart", {
                credentials: "include"
            });

            const data = await response.json();

            if (response.ok) {
                setCartCount(data.totalItems || 0);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const fetchWishlist = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/wishlist", {
                credentials: "include"
            });

            const data = await response.json();

            if (response.ok) {
                const products = data.wishlist?.products || [];
                setWishlistProducts(products);
                setWishlistCount(products.length);
            }
        } catch (error) {
            console.log(error);
        }
    };

    const addToWishlist = async (productId) => {
        try {
            const response = await fetch("http://localhost:5000/api/wishlist/add", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ productId })
            });

            const data = await response.json();

            if (response.ok) {
                await fetchWishlist();
            }

            return data;
        } catch (error) {
            console.log(error);
            return { message: "Something went wrong" };
        }
    };

    const removeFromWishlist = async (productId) => {
        try {
            const response = await fetch("http://localhost:5000/api/wishlist/remove", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ productId })
            });

            const data = await response.json();

            if (response.ok) {
                await fetchWishlist();
            }

            return data;
        } catch (error) {
            console.log(error);
            return { message: "Something went wrong" };
        }
    };

    const isInWishlist = (productId) => {
        return wishlistProducts.some(
            product => product._id === productId
        );
    };

    useEffect(() => {
        if (user?.role === "user") {
            fetchCart();
            fetchWishlist();
        } else {
            setCartCount(0);
            setWishlistCount(0);
            setWishlistProducts([]);
        }
    }, [user?.role]);

    return (
        <cartContext.Provider
            value={{
                cartCount,
                setCartCount,
                fetchCart,
                wishlistCount,
                setWishlistCount,
                wishlistProducts,
                fetchWishlist,
                addToWishlist,
                removeFromWishlist,
                isInWishlist
            }}
        >
            {children}
        </cartContext.Provider>
    );
}

export { CartProvider };
export default cartContext;
