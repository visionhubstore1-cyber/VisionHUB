
import { useState, useEffect, useContext } from "react";
import Navbar from "../components/navbar";
import Notification from "../components/Notification";
import authContext from "../Context/authContext";
import cartContext from "../Context/cartContext";
import "./cart.css";
import { useNavigate } from "react-router";

function Cart() {
    const { user } = useContext(authContext);
    const { cartCount, setCartCount } = useContext(cartContext);
    const navigate = useNavigate();

    const [cart, setCart] = useState([]);
    const [totalAmount, setTotalAmount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState(null);

    const fetchCart = async () => {
        try {
            const response = await fetch("/api/cart", {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load cart.");
            }

            setCart(data.cart.items || []);
            setCartCount(data.totalItems || 0);
            setTotalAmount(data.totalAmount || 0);

            return true;

        } catch (error) {
            console.log(error);

            setNotification({
                type: "error",
                message: error.message || "Unable to load cart. Please try again."
            });

            return false;

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, []);

    const updateQuantity = async (productId, variantId, quantity) => {
        try {
            const response = await fetch("/api/cart/update", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    productId,
                    variantId,
                    quantity
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setNotification({
                    type: "error",
                    message: data.message || "Unable to update quantity."
                });
                return;
            }

            await fetchCart();

        } catch (error) {
            console.log(error);

            setNotification({
                type: "error",
                message: "Unable to update quantity. Please try again."
            });
        }
    };

    const removeItem = async (productId, variantId) => {
        try {
            const response = await fetch("/api/cart/remove", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    productId,
                    variantId
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setNotification({
                    type: "error",
                    message: data.message || "Unable to remove item."
                });
                return;
            }

            const refreshed = await fetchCart();

            if (refreshed) {
                setNotification({
                    type: "success",
                    message: "Item removed from cart successfully."
                });
            }

        } catch (error) {
            console.log(error);

            setNotification({
                type: "error",
                message: "Unable to remove item. Please try again."
            });
        }
    };

    if (loading) {
        return (
            <>
                <Navbar user={user} />
                <p>Loading cart...</p>
            </>
        );
    }

    return (
        <>
            <Navbar user={user} />

            <Notification
                notification={notification}
                setNotification={setNotification}
            />

            <div className="cart-page">
                <h2>My Cart</h2>

                {cart.length === 0 ? (
                    <p>Your cart is empty</p>
                ) : (
                    <div className="cart-layout">
                        <div className="cart-items">
                            {cart.map(item => (
                                    <div
                                        className={`cart-item ${!item.isAvailable ? "cart-item-unavailable" : ""}`}
                                        key={item.variantId}
                                    >
                                    <img
                                        src={
                                            item.image
                                                ? item.image.startsWith("http")
                                                    ? item.image
                                                    : `http://localhost:5000/${item.image.replace(/^\/+/, "")}`
                                                : "/placeholder-product.png"
                                        }
                                        alt={item.name}
                                    />
                                    <div className="cart-item-details">
                                        <h3>{item.name}</h3>
                                        {!item.isAvailable && (
                                            <p className="cart-error">
                                                This product is currently unavailable.
                                            </p>
                                        )}                                        

                                        <div className="cart-item-price">
                                            <span>
                                                ₹{item.finalPrice ?? item.price}
                                            </span>

                                            {item.discountPercentage > 0 ? (
                                                <>
                                                    <del>₹{item.price}</del>
                                                    <span className="offer-tag">
                                                        {item.discountPercentage}% OFF
                                                    </span>
                                                </>
                                            ) : (
                                                item.originalPrice > item.price && (
                                                    <del>₹{item.originalPrice}</del>
                                                )
                                            )}
                                        </div>

                                        <div className="cart-quantity">
                                            <button
                                                disabled={item.quantity <= 1}
                                                onClick={() =>
                                                    updateQuantity(
                                                        item.productId,
                                                        item.variantId,
                                                        item.quantity - 1
                                                    )
                                                }
                                            >
                                                -
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button
                                                disabled={item.quantity >= item.stock}
                                                onClick={() =>
                                                    updateQuantity(
                                                        item.productId,
                                                        item.variantId,
                                                        item.quantity + 1
                                                    )
                                                }
                                            >
                                                +
                                            </button>
                                        </div>

                                        <button
                                            className="remove-cart-item"
                                            onClick={() =>
                                                removeItem(
                                                    item.productId,
                                                    item.variantId
                                                )
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>

                                    <p className="cart-item-total">
                                        ₹{item.itemTotal}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="cart-summary">
                            <h3>Cart Summary</h3>

                            <p>Total Items: {cartCount}</p>

                            <h3>Total: ₹{totalAmount}</h3>

                            <button
                                className="checkout-button"
                                disabled={cart.some(item => !item.isAvailable)}
                                onClick={() => navigate("/checkout", {
                                    state: {
                                        checkoutType: "Cart",
                                        checkoutSessionId: crypto.randomUUID()
                                    }
                                })}
                            >
                                Proceed to Checkout
                            </button>
                            
                
                       </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Cart;
