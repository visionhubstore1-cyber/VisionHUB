
import React, { useContext, useState, useEffect, useRef } from "react";
import authContext from "../Context/authContext";
import cartContext from "../Context/cartContext";
import { useNavigate, useLocation } from "react-router";
import "./checkout.css";
import Navbar from "../components/navbar";
import { validateAddress } from "../utils/addressValidation";
import {
    calculateSubtotal,
    calculateDeliveryCharge,
    calculateFinalAmount,
    calculateOriginalSubtotal,
    calculateOfferDiscount,
    calculateFinalDiscount
} from "../utils/checkoutCalculations";
const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        const existingScript = document.querySelector(
            'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
        );

        if (existingScript) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};

function Checkout() {
    const messageTimerRef = useRef(null);
    const requestRef = useRef(false);

    const navigate = useNavigate();
    const location = useLocation();

    const idempotencyKeyRef = useRef(
        location.state?.checkoutSessionId || crypto.randomUUID()
    );

    const checkoutType = location.state?.checkoutType;

    const { user, refreshUser } = useContext(authContext);
    const { setCartCount } = useContext(cartContext);

    const [checkoutAddresses, setCheckoutAddresses] = useState(
        user?.addresses || []
    );

    const addresses = checkoutAddresses;

    const [selectedAddressId, setSelectedAddressId] = useState(() => {
        const defaultAddress = user?.addresses?.find(
            address => address.isDefault
        );
        return defaultAddress?._id || "";
    });

    const [showAddresses, setShowAddresses] = useState(false);
    const [showAddAddress, setShowAddAddress] = useState(false);
    const [addressSaving, setAddressSaving] = useState(false);
    const [addressError, setAddressError] = useState("");
    const [addressErrors, setAddressErrors] = useState({});
    const [newAddress, setNewAddress] = useState({
        recipientName: "",
        phone: "",
        addressLine: "",
        city: "",
        state: "",
        postalCode: "",
        country: "India",
        addressType: "Home",
        isDefault: false
    });

    const [paymentMethod, setPaymentMethod] = useState("COD");

    const [cart, setCart] = useState([]);
    const [productDetails, setProductDetails] = useState(null);
    const [buyNowProduct, setBuyNowProduct] = useState(null);

    const [couponCode, setCouponCode] = useState("");
    const [couponDiscount, setCouponDiscount] = useState(0);
    const [couponApplied, setCouponApplied] = useState(false);

    const [loading, setLoading] = useState(false);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [couponLoading, setCouponLoading] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("error");

    const [showAvailableCoupons, setShowAvailableCoupons] = useState(false);
    const [availableCoupons, setAvailableCoupons] = useState([]);
    const [availableCouponsLoading, setAvailableCouponsLoading] = useState(false);

    const deliveryCharge = 50;

    const selectedAddress = addresses.find(
        address => String(address._id) === String(selectedAddressId)
    );

    const showCheckoutMessage = (text, type = "error") => {
        clearTimeout(messageTimerRef.current);

        setMessage(text);
        setMessageType(type);

        if (text) {
            messageTimerRef.current = setTimeout(() => {
                setMessage("");
                setMessageType("error");
                messageTimerRef.current = null;
            }, 3000);
        }
    };

    useEffect(() => {
        return () => clearTimeout(messageTimerRef.current);
    }, []);

    
    useEffect(() => {
        if (user?.addresses) {
            setCheckoutAddresses(user.addresses);
        }
    }, [user?._id]);

   
    useEffect(() => {
        if (selectedAddressId) return;

        const defaultAddress = addresses.find(
            address => address.isDefault
        );

        if (defaultAddress) {
            setSelectedAddressId(String(defaultAddress._id));
        }
    }, [addresses, selectedAddressId]);

    useEffect(() => {
        if (checkoutType === "BuyNow") {
            const details = {
                productId: location.state.productId,
                variantId: location.state.variantId,
                quantity: location.state.quantity
            };

            setProductDetails(details);
            fetchBuyNowProduct(details);
        } else if (checkoutType === "Cart") {
            fetchCart();
        } else {
            setSummaryLoading(false);
        }
    }, [checkoutType, location.state]);

    const orderItems = checkoutType === "BuyNow"
        ? buyNowProduct ? [buyNowProduct] : []
        : cart;

    const originalSubtotal = calculateOriginalSubtotal(orderItems);

    const offerDiscount = calculateOfferDiscount(orderItems);

    const subtotal = calculateSubtotal(orderItems);

    const finalDiscount = calculateFinalDiscount(
        couponDiscount,
        subtotal
    );

    const currentDeliveryCharge = calculateDeliveryCharge(
        subtotal,
        deliveryCharge
    );

    const finalAmount = calculateFinalAmount(
        subtotal,
        currentDeliveryCharge,
        finalDiscount
    );

    const getImageUrl = (image) => {
        if (!image) return "/placeholder-product.png";
        if (image.startsWith("http")) return image;

        return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
    };

    const fetchCart = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/cart", {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load cart.");
            }

            setCart(data.cart.items || []);
            setCartCount(data.totalItems || 0);

        } catch (error) {
            console.log(error);
            showCheckoutMessage(error.message || "Unable to load cart. Please try again.");

        } finally {
            setSummaryLoading(false);
        }
    };

    const fetchBuyNowProduct = async (details) => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/products/${details.productId}`,
                { credentials: "include" }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load product.");
            }

            const product = data.product || data;

            const variant = product.variants?.find(
                item => item._id === details.variantId
            );

            if (variant) {
                setBuyNowProduct({
                    name: product.name,
                    image: product.images?.[0] || "",
                    price: variant.price,
                    originalPrice: variant.originalPrice,
                    discountPercentage: variant.discountPercentage || 0,
                    discountAmount: variant.discountAmount || 0,
                    finalPrice: variant.finalPrice ?? variant.price,
                    quantity: details.quantity,
                    stock: variant.stock,
                    isAvailable: variant.isActive && variant.stock >= details.quantity
                });
            } else {
                showCheckoutMessage("Selected product variant is unavailable.");
            }

        } catch (error) {
            console.log(error);
            showCheckoutMessage(error.message || "Unable to load product. Please try again.");

        } finally {
            setSummaryLoading(false);
        }
    };

    const resetNewAddress = () => {
        setNewAddress({
            recipientName: "",
            phone: "",
            addressLine: "",
            city: "",
            state: "",
            postalCode: "",
            country: "India",
            addressType: "Home",
            isDefault: false
        });
    };

        const handleNewAddressChange = (e) => {
            const { name, value, type, checked } = e.target;

            setNewAddress(previous => ({
                ...previous,
                [name]: type === "checkbox" ? checked : value
            }));

            setAddressErrors(previous => ({
                ...previous,
                [name]: ""
            }));
        };

        const handleSaveNewAddress = async (e) => {
            e.preventDefault();

            if (addressSaving) return;

            const validationErrors = validateAddress(newAddress);
            setAddressErrors(validationErrors);

            if (Object.keys(validationErrors).length > 0) {
                return;
            }

            try {
                setAddressSaving(true);
                setAddressError("");

                const response = await fetch("http://localhost:5000/api/addresses", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(newAddress)
                });

                const data = await response.json();

                if (!response.ok) {
                    if (Array.isArray(data.errors)) {
                        const backendErrors = {};

                        data.errors.forEach(item => {
                            backendErrors[item.path || item.field] =
                                item.msg || item.message;
                        });

                        setAddressErrors(backendErrors);
                    } else {
                        setAddressError(data.message || "Unable to save address.");
                    }

                    return;
                }

                const savedAddresses = data.addresses || [];
                const savedAddress = savedAddresses[savedAddresses.length - 1];

                if (!savedAddress?._id) {
                    throw new Error("Unable to select the saved address.");
                }

                setCheckoutAddresses(savedAddresses);
                setSelectedAddressId(String(savedAddress._id));

                setShowAddAddress(false);
                setShowAddresses(false);
                resetNewAddress();
                setAddressErrors({});

                showCheckoutMessage(
                    "Address saved and selected successfully.",
                    "success"
                );

            } catch (error) {
                setAddressError(error.message || "Unable to save address.");
            } finally {
                setAddressSaving(false);
            }
        };

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) {
            showCheckoutMessage("Please enter a coupon code.");
            return;
        }

        if (subtotal <= 0) {
            showCheckoutMessage("No items available to apply coupon.");
            return;
        }

        try {
            setCouponLoading(true);
            showCheckoutMessage("");

            const response = await fetch(
                "http://localhost:5000/api/coupon/validate",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        code: couponCode.trim().toUpperCase(),
                        subtotal
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setCouponDiscount(0);
                setCouponApplied(false);
                showCheckoutMessage(data.message || "Invalid coupon code.");
                return;
            }

            setCouponDiscount(Number(data.discount));
            setCouponCode(data.couponCode || couponCode.trim().toUpperCase());
            setCouponApplied(true);

            showCheckoutMessage(
                data.message || "Coupon applied successfully.",
                "success"
            );

        } catch (error) {
            console.log(error);
            setCouponDiscount(0);
            setCouponApplied(false);
            showCheckoutMessage("Unable to validate coupon. Please try again.");

        } finally {
            setCouponLoading(false);
        }
    };

    const fetchAvailableCoupons = async () => {
        try {
            setAvailableCouponsLoading(true);

            const response = await fetch(
                `http://localhost:5000/api/coupon/available?subtotal=${subtotal}`,
                { credentials: "include" }
            );

            const data = await response.json();

            if (!response.ok) {
                setAvailableCoupons([]);
                showCheckoutMessage(data.message || "Unable to fetch available coupons.");
                return;
            }

            setAvailableCoupons(data.coupons || []);

        } catch (error) {
            console.log(error);
            showCheckoutMessage("Unable to fetch available coupons.");

        } finally {
            setAvailableCouponsLoading(false);
        }
    };

    const handleProceedtoPay = async () => {
        if (!["COD", "Razorpay", "Wallet"].includes(paymentMethod)) return;
        if (requestRef.current) return;

        if (!selectedAddressId) {
            showCheckoutMessage("Please select a delivery address.");
            return;
        }

        if (orderItems.length === 0) {
            showCheckoutMessage("No items available for checkout.");
            return;
        }

        if (checkoutType === "BuyNow" && !buyNowProduct?.isAvailable) {
            showCheckoutMessage("Selected product is unavailable or out of stock.");
            return;
        }

        if (checkoutType === "Cart" && orderItems.some(item => !item.isAvailable)) {
            showCheckoutMessage("Some cart items are unavailable or out of stock.");
            return;
        }

        try {
            requestRef.current = true;
            setLoading(true);
            showCheckoutMessage("");

            const response = await fetch("http://localhost:5000/api/orders/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    checkoutType,
                    addressId: selectedAddressId,
                    idempotencyKey: idempotencyKeyRef.current,
                    paymentMethod,
                    couponCode: couponApplied ? couponCode : null,
                    ...(checkoutType === "BuyNow" && productDetails)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                showCheckoutMessage(data.message || "Unable to create order.");
                return;
            }

            const order = data.order;

            if (paymentMethod === "COD" || paymentMethod === "Wallet") {
                if (checkoutType === "Cart") setCartCount(0);

                navigate("/order-success", {
                    state: { order },
                    replace: true
                });

                return;
            }

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                showCheckoutMessage("Unable to load payment service. Please try again.");
                return;
            }

            const razorpayResponse = await fetch(
                "http://localhost:5000/api/payments/create-order",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ orderId: order._id })
                }
            );

            const razorpayData = await razorpayResponse.json();

            if (!razorpayResponse.ok) {
                showCheckoutMessage(razorpayData.message || "Unable to start payment.");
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
                                headers: { "Content-Type": "application/json" },
                                credentials: "include",
                                body: JSON.stringify({
                                    orderId: order._id,
                                    razorpay_payment_id: paymentResponse.razorpay_payment_id,
                                    razorpay_signature: paymentResponse.razorpay_signature
                                })
                            }
                        );

                        const verifyData = await verifyResponse.json();

                        if (!verifyResponse.ok) {
                            showCheckoutMessage(
                                verifyData.message || "Payment verification failed."
                            );
                            return;
                        }

                        const verifiedOrder =
                            verifyData.verifiedOrder || verifyData.order;

                        if (verifiedOrder?.paymentStatus === "Refunded") {
                            navigate("/order-success", {
                                state: { order: verifiedOrder },
                                replace: true
                            });
                            return;
                        }

                        if (checkoutType === "Cart") setCartCount(0);

                        navigate("/order-success", {
                            state: { order: verifiedOrder },
                            replace: true
                        });

                    } catch (error) {
                        console.log(error);
                        showCheckoutMessage(
                            "Payment verification failed. Please contact support."
                        );
                    }
                },

                modal: {
                    ondismiss: () => {
                        showCheckoutMessage(
                            "Payment was cancelled. You can try again.",
                            "info"
                        );
                    }
                },

                prefill: {
                    name: user?.name || "",
                    email: user?.email || "",
                    contact: selectedAddress?.phone || ""
                },

                theme: { color: "#2563eb" }
            };

            const paymentObject = new window.Razorpay(options);

            paymentObject.on("payment.failed", (paymentFailure) => {
                navigate("/order-failure", {
                    state: {
                        order,
                        reason: paymentFailure.error.description || "Payment failed. Please retry."
                    },
                    replace: true
                });
            });

            paymentObject.open();

        } catch (error) {
            console.log(error);
            showCheckoutMessage("Something went wrong. Please try again.");

        } finally {
            setLoading(false);
            requestRef.current = false;
        }
    };

    return (
        <>
            <Navbar />

            <div className="checkout-page">
                <h2>Checkout</h2>

                <div className="checkout-container">
                    <div className="checkout-left">

                        <section className="checkout-address">
                            <h3>2. Shipping Address</h3>

                            {selectedAddress ? (
                                <>
                                    <h4>{selectedAddress.recipientName}</h4>
                                    <p>{selectedAddress.phone}</p>
                                    <p>{selectedAddress.addressLine}</p>
                                    <p>{selectedAddress.city}, {selectedAddress.state}</p>
                                    <p>{selectedAddress.postalCode}</p>
                                    <p>{selectedAddress.addressType}</p>
                                </>
                            ) : (
                                <p>Please select a delivery address.</p>
                            )}

                            <button
                                type="button"
                                className="change-address-btn"
                                onClick={() => setShowAddresses(!showAddresses)}
                            >
                                Change Address
                            </button>

                            <button
                                type="button"
                                className="add-address-btn"
                                onClick={() => {
                                    setAddressError("");
                                    setAddressErrors({});
                                    setShowAddAddress(true);
                                }}
                            >
                                + Add New Address
                            </button>

                            {showAddresses && (
                                <div className="saved-addresses">
                                    {addresses.map(address => (
                                        <div
                                            key={address._id}
                                            className={`saved-address-card ${
                                                String(selectedAddressId) === String(address._id) ? "selected" : ""
                                            }`}
                                            onClick={() => {
                                                setSelectedAddressId(String(address._id));
                                                setShowAddresses(false);
                                                showCheckoutMessage("");
                                            }}
                                        >
                                            <h4>{address.recipientName}</h4>
                                            <p>{address.phone}</p>
                                            <p>{address.addressLine}</p>
                                            <p>{address.city}, {address.state}</p>
                                            <p>{address.postalCode}</p>
                                            <p>{address.addressType}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="payment-method-section">
                            <h3>3. Choose Payment Method</h3>

                            <div
                                className={`payment-option ${paymentMethod === "COD" ? "selected" : ""}`}
                                onClick={() => {
                                    setPaymentMethod("COD");
                                    showCheckoutMessage("");
                                }}
                            >
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    checked={paymentMethod === "COD"}
                                    onChange={() => {
                                        setPaymentMethod("COD");
                                        showCheckoutMessage("");
                                    }}
                                />
                                <span>Cash on Delivery</span>
                            </div>

                            <div
                                className={`payment-option ${paymentMethod === "Razorpay" ? "selected" : ""}`}
                                onClick={() => {
                                    setPaymentMethod("Razorpay");
                                    showCheckoutMessage("");
                                }}
                            >
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    checked={paymentMethod === "Razorpay"}
                                    onChange={() => {
                                        setPaymentMethod("Razorpay");
                                        showCheckoutMessage("");
                                    }}
                                />
                                <span>Razorpay</span>
                            </div>

                            <div
                                className={`payment-option ${paymentMethod === "Wallet" ? "selected" : ""}`}
                                onClick={() => {
                                    setPaymentMethod("Wallet");
                                    showCheckoutMessage("");
                                }}
                            >
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    checked={paymentMethod === "Wallet"}
                                    onChange={() => {
                                        setPaymentMethod("Wallet");
                                        showCheckoutMessage("");
                                    }}
                                />
                                <span>My Wallet</span>
                            </div>
                        </section>
                    </div>

                    <div className="checkout-right">

                        <section className="coupon-section">
                            <h3>Apply Coupon</h3>

                            <div className="coupon-input-group">
                                <input
                                    type="text"
                                    value={couponCode}
                                    onChange={e => {
                                        setCouponCode(e.target.value);
                                        setCouponDiscount(0);
                                        setCouponApplied(false);
                                        showCheckoutMessage("");
                                    }}
                                    placeholder="Enter coupon code"
                                />

                                <button
                                    type="button"
                                    onClick={handleApplyCoupon}
                                    disabled={!couponCode.trim() || couponLoading || couponApplied}
                                >
                                    {couponLoading ? "Applying..." : couponApplied ? "Applied" : "Apply"}
                                </button>
                            </div>

                            {couponApplied && (
                                <p>Coupon discount: ₹{couponDiscount}</p>
                            )}

                            <button
                                type="button"
                                className="available-coupons-toggle"
                                onClick={() => {
                                    const nextState = !showAvailableCoupons;
                                    setShowAvailableCoupons(nextState);
                                    if (nextState) fetchAvailableCoupons();
                                }}
                            >
                                {showAvailableCoupons
                                    ? "Hide Available Coupons ▲"
                                    : "See Available Coupons ▼"}
                            </button>

                            {showAvailableCoupons && (
                                <div className="available-coupons-list">
                                    {availableCouponsLoading ? (
                                        <p>Loading available coupons...</p>
                                    ) : availableCoupons.length === 0 ? (
                                        <p>No available coupons for this order.</p>
                                    ) : (
                                        availableCoupons.map(coupon => (
                                            <div className="available-coupon-card" key={coupon._id}>
                                                <div>
                                                    <h4>{coupon.code}</h4>
                                                    <p>
                                                        {coupon.discountType === "Percentage"
                                                            ? `${coupon.discountValue}% discount`
                                                            : `₹${coupon.discountValue} discount`}
                                                    </p>
                                                    <small>Minimum purchase: ₹{coupon.minPurchase}</small>
                                                    {coupon.maxDiscount !== null &&
                                                        coupon.discountType === "Percentage" && (
                                                            <small>Maximum discount: ₹{coupon.maxDiscount}</small>
                                                        )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCouponCode(coupon.code);
                                                        setCouponDiscount(0);
                                                        setCouponApplied(false);
                                                        showCheckoutMessage("");
                                                    }}
                                                >
                                                    Select
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </section>

                        <section className="order-summary">
                            <h3>Order Summary</h3>

                            {summaryLoading ? (
                                <p>Loading order summary...</p>
                            ) : orderItems.length === 0 ? (
                                <p>No items found.</p>
                            ) : (
                                <>
                                    <div className="summary-items">
                                        {orderItems.map((item, index) => (
                                            <div className="summary-item" key={item.variantId || index}>
                                                <img src={getImageUrl(item.image)} alt={item.name} />
                                                <div>
                                                    <h4>{item.name}</h4>
                                                    <p>₹{item.finalPrice ?? item.price} × {item.quantity}</p>

                                                    {item.discountPercentage > 0 && (
                                                        <>
                                                            <del>₹{item.price}</del>
                                                            <span className="offer-tag">
                                                                {item.discountPercentage}% OFF
                                                            </span>
                                                        </>
                                                    )}

                                                    <p>₹{(item.finalPrice ?? item.price) * item.quantity}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="summary-total-row">
                                        <span>Original Subtotal</span>
                                        <span>₹{originalSubtotal}</span>
                                    </div>

                                    <div className="summary-total-row">
                                        <span>Offer Discount</span>
                                        <span>- ₹{offerDiscount}</span>
                                    </div>

                                    <div className="summary-total-row">
                                        <span>Subtotal After Offer</span>
                                        <span>₹{subtotal}</span>
                                    </div>

                                    <div className="summary-total-row">
                                        <span>Delivery Charge</span>
                                        <span>₹{currentDeliveryCharge}</span>
                                    </div>

                                    <div className="summary-total-row">
                                        <span>Coupon Discount</span>
                                        <span>- ₹{finalDiscount}</span>
                                    </div>

                                    <div className="summary-grand-total">
                                        <strong>Total Amount</strong>
                                        <strong>₹{finalAmount}</strong>
                                    </div>
                                </>
                            )}
                        </section>

                        <button
                            className="continue-btn"
                            disabled={loading || summaryLoading || orderItems.length === 0}
                            onClick={handleProceedtoPay}
                        >
                            {loading
                                ? "Processing..."
                                : paymentMethod === "COD"
                                    ? "Place Order"
                                    : "Proceed to Pay"}
                        </button>

                        {message && (
                            <p
                                className={`checkout-feedback ${messageType}`}
                                role={messageType === "error" ? "alert" : "status"}
                            >
                                {message}
                            </p>
                        )}
                    </div>
                </div>

                {showAddAddress && (
                    <div className="checkout-address-overlay">
                        <div
                            className="checkout-address-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="add-address-title"
                        >
                            <div className="checkout-address-modal-header">
                                <h2 id="add-address-title">Add New Address</h2>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddAddress(false);
                                        setAddressError("");
                                        resetNewAddress();
                                    }}
                                    disabled={addressSaving}
                                    aria-label="Close"
                                >
                                    ×
                                </button>
                            </div>

                            <form onSubmit={handleSaveNewAddress} noValidate>
                                {addressError && (
                                    <p className="address-modal-error" role="alert">
                                        {addressError}
                                    </p>
                                )}

                                <div className="checkout-address-form-grid">
                                    <div>
                                        <label>Full Name</label>
                                        <input
                                            type="text"
                                            name="recipientName"
                                            value={newAddress.recipientName}
                                            onChange={handleNewAddressChange}
                                            placeholder="Enter full name"
                                            required
                                        />
                                        {addressErrors.recipientName && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.recipientName}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div>
                                        <label>Phone Number</label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={newAddress.phone}
                                            onChange={handleNewAddressChange}
                                            placeholder="Enter phone number"
                                            required
                                        />
                                        {addressErrors.phone && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.phone}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div className="address-modal-full">
                                        <label>Email Address</label>
                                        <input type="email" value={user?.email || ""} readOnly />
                                    </div>

                                    <div className="address-modal-full">
                                        <label>Address Line 1</label>
                                        <input
                                            type="text"
                                            name="addressLine"
                                            value={newAddress.addressLine}
                                            onChange={handleNewAddressChange}
                                            placeholder="House number, street name"
                                            required
                                        />
                                        {addressErrors.addressLine && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.addressLine}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div>
                                        <label>City</label>
                                        <input
                                            type="text"
                                            name="city"
                                            value={newAddress.city}
                                            onChange={handleNewAddressChange}
                                            placeholder="Enter city"
                                            required
                                        />
                                        {addressErrors.city && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.city}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div>
                                        <label>State</label>
                                        <input
                                            type="text"
                                            name="state"
                                            value={newAddress.state}
                                            onChange={handleNewAddressChange}
                                            placeholder="Enter state"
                                            required
                                        />
                                        {addressErrors.state && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.state}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div>
                                        <label>ZIP / Postal Code</label>
                                        <input
                                            type="text"
                                            name="postalCode"
                                            value={newAddress.postalCode}
                                            onChange={handleNewAddressChange}
                                            placeholder="Enter postal code"
                                            required
                                        />
                                        {addressErrors.postalCode && (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.postalCode}
                                            </p>
                                        )}                                        
                                    </div>

                                    <div>
                                        <label>Country</label>
                                        <input
                                            type="text"
                                            name="country"
                                            value={newAddress.country}
                                            onChange={handleNewAddressChange}
                                            required
                                        />
                                        {addressErrors.country&& (
                                            <p className="checkout-address-field-error">
                                                {addressErrors.country}
                                            </p>
                                        )}                                        
                                    </div>
                                </div>

                                <div className="address-modal-type">
                                    <h4>Address Type</h4>

                                    {["Home", "Work", "Other"].map(type => (
                                        <label key={type}>
                                            <input
                                                type="radio"
                                                name="addressType"
                                                value={type}
                                                checked={newAddress.addressType === type}
                                                onChange={handleNewAddressChange}
                                            />
                                            {type === "Other" ? "Office" : type}
                                        </label>
                                    ))}
                                </div>

                                <div className="address-modal-default">
                                    <label>
                                        <input
                                            type="checkbox"
                                            name="isDefault"
                                            checked={newAddress.isDefault}
                                            onChange={handleNewAddressChange}
                                        />
                                        Make Default Address
                                    </label>
                                </div>

                                <div className="address-modal-actions">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAddAddress(false);
                                            setAddressError("");
                                            resetNewAddress();
                                        }}
                                        disabled={addressSaving}
                                    >
                                        Cancel
                                    </button>

                                    <button type="submit" disabled={addressSaving}>
                                        {addressSaving ? "Saving..." : "Save Address"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Checkout;
