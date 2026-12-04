
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import Navbar from "../components/navbar";
import "./orderSuccess.css";

const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        const script = document.createElement("script");

        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};

function OrderFailure() {
    const location = useLocation();
    const navigate = useNavigate();

    const order = location.state?.order;
    const reason = location.state?.reason || "Your payment could not be completed.";

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const formatPrice = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    const handleRetryPayment = async () => {
        if (loading || !order?._id) return;

        try {
            setLoading(true);
            setMessage("");

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                setMessage("Unable to load Razorpay. Please try again.");
                return;
            }

            const razorpayResponse = await fetch(
                "http://localhost:5000/api/payments/create-order",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        orderId: order._id
                    })
                }
            );

            const razorpayData = await razorpayResponse.json();

            if (!razorpayResponse.ok) {
                setMessage(
                    razorpayData.message || "Unable to start payment."
                );
                return;
            }

            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: razorpayData.razorpayOrder.amount,
                currency: razorpayData.razorpayOrder.currency,
                name: "VisionHUB",
                description: "Order Payment",
                order_id: razorpayData.razorpayOrder.id,

                handler: async (paymentResponse) => {
                    try {
                        const verifyResponse = await fetch(
                            "http://localhost:5000/api/payments/verify",
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                credentials: "include",
                                body: JSON.stringify({
                                    orderId: order._id,
                                    razorpay_payment_id:
                                        paymentResponse.razorpay_payment_id,
                                    razorpay_signature:
                                        paymentResponse.razorpay_signature
                                })
                            }
                        );

                        const verifyData = await verifyResponse.json();

                        if (!verifyResponse.ok) {
                            setMessage(
                                verifyData.message ||
                                "Payment verification failed."
                            );
                            return;
                        }

                        const verifiedOrder =
                            verifyData.verifiedOrder || verifyData.order;

                        navigate("/order-success", {
                            state: {
                                order: verifiedOrder
                            },
                            replace: true
                        });

                    } catch (error) {
                        console.log(error);
                        setMessage(
                            "Payment verification failed. Please contact support."
                        );
                    }
                },

                modal: {
                    ondismiss: () => {
                        setMessage("Payment was cancelled. You can retry again.");
                    }
                },

                theme: {
                    color: "#2563eb"
                }
            };

            const paymentObject = new window.Razorpay(options);

            paymentObject.on("payment.failed", (response) => {
                setMessage(
                    response.error.description ||
                    "Payment failed. Please try again."
                );
            });

            paymentObject.open();

        } catch (error) {
            console.log(error);
            setMessage("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (!order) {
        return (
            <>
                <Navbar />
                <div className="order-success-empty">
                    <h2>Payment details not found</h2>
                    <button onClick={() => navigate("/products")}>
                        Continue Shopping
                    </button>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />

            <div className="order-success-page">
                <div className="order-progress">
                    <span>1. Cart</span>
                    <span>2. Shipping</span>
                    <span>3. Payment</span>
                </div>

                <section className="order-success-container">
                    <div className="failure-icon">
                        ✕
                    </div>

                    <h1>Payment Failed!</h1>

                    <p>
                        We couldn't complete your payment.
                        Your order has not been paid successfully.
                    </p>

                    <div className="success-order-id">
                        <strong>ORDER ID:</strong>
                        <span>#{order._id}</span>
                    </div>

                    <div className="success-price-summary">
                        <div>
                            <span>Order Amount</span>
                            <strong>{formatPrice(order.totalAmount)}</strong>
                        </div>
                    </div>

                    <div className="success-status">
                        <p>
                            Payment Status:{" "}
                            <strong>{order.paymentStatus}</strong>
                        </p>
                        <p>
                            Reason: <strong>{reason}</strong>
                        </p>
                    </div>

                    {message && (
                        <p className="checkout-message">{message}</p>
                    )}

                    <div className="success-buttons">
                        {order.paymentMethod === "Razorpay" &&
                            order.paymentStatus === "Pending" && (
                                <button
                                    onClick={handleRetryPayment}
                                    disabled={loading}
                                >
                                    {loading ? "Processing..." : "Retry Payment"}
                                </button>
                            )}

                        <button
                            onClick={() => navigate("/products")}
                            disabled={loading}
                        >
                            Continue Shopping
                        </button>

                        <button
                            onClick={() => navigate("/profile/my-orders")}
                            disabled={loading}
                        >
                            View My Orders
                        </button>
                    </div>
                </section>
            </div>
        </>
    );
}

export default OrderFailure;
