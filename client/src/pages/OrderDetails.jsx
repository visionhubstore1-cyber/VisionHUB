
import { useEffect, useState, useContext } from "react";
import { useNavigate, useParams } from "react-router";
import Navbar from "../components/navbar";
import ProfileNav from "../components/profileNav";
import authContext from "../Context/authContext";
import "./OrderDetails.css";
import "../pages/profile.css";

function OrderDetails() {
    const { user, logoutUser } = useContext(authContext);
    const { id } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [invoiceLoading, setInvoiceLoading] = useState(false);
    const [invoiceMessage, setInvoiceMessage] = useState("");

    const [cancelLoading, setCancelLoading] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancellationReason, setCancellationReason] = useState("");
    const [selectedItem, setSelectedItem] = useState(null);

    const [returnLoading, setReturnLoading] = useState(false);
    const [showReturnModal, setShowReturnModal] = useState(false);
    const [returnReason, setReturnReason] = useState("");

    const [actionMessage, setActionMessage] = useState(null);
    const showActionMessage = (type, message, itemId) => {
        setActionMessage({
            type,
            message,
            itemId
        });
    };    

        useEffect(() => {
            if (!actionMessage) return;

            const timer = setTimeout(() => {
                setActionMessage(null);
            }, 3000);

            return () => clearTimeout(timer);
        }, [actionMessage]);    

    useEffect(() => {
        const fetchOrderDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `/api/orders/my-orders/${id}`,
                    { method: "GET", credentials: "include" }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch order details");
                }

                setOrder(data.order);
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrderDetails();
    }, [id]);

    const handleDownloadInvoice = async () => {
        if (invoiceLoading) return;

        try {
            setInvoiceLoading(true);
            setInvoiceMessage("");

            const response = await fetch(
                `/api/invoices/${order._id}`,
                { method: "GET", credentials: "include" }
            );

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || "Unable to download invoice");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `VisionHUB-Invoice-${order._id}.pdf`;

            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            setInvoiceMessage(error.message || "Invoice download failed");
        } finally {
            setInvoiceLoading(false);
        }
    };

    const handleCancelOrder = async () => {
        if (cancelLoading) return;

        if (!selectedItem) {
            showActionMessage("error", "Please select a product to cancel", null);
            return;
        }

        const actionItemId = selectedItem._id;

        try {
            setCancelLoading(true);
            setActionMessage(null);

            const response = await fetch(
                `/api/orders/my-orders/${id}/cancel`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        itemId: selectedItem._id,
                        cancellationReason
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to cancel product");
            }

            setOrder(data.order);
            setShowCancelModal(false);
            setSelectedItem(null);
            setCancellationReason("");

            showActionMessage("success", data.message, actionItemId);

        } catch (error) {
            showActionMessage(
                "error",
                error.message || "Product cancellation failed",
                actionItemId
            );
        } finally {
            setCancelLoading(false);
        }
    };

    const handleReturnOrder = async () => {
        if (returnLoading) return;

        if (!selectedItem) {
            showActionMessage("error", "Please select a product to return", null);
            return;
        }

        if (!returnReason.trim()) {
            showActionMessage(
                "error",
                "Please enter a return reason", 
                selectedItem._id
            );
            return;
        }

        const actionItemId = selectedItem._id;

        try {
            setReturnLoading(true);
            setActionMessage(null);

            const response = await fetch(
                `/api/orders/my-orders/${id}/return`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        itemId: selectedItem._id,
                        reason: returnReason
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to submit return request");
            }

            setOrder(data.order);
            setShowReturnModal(false);
            setSelectedItem(null);
            setReturnReason("");

            showActionMessage("success", data.message, actionItemId);

        } catch (error) {
            showActionMessage(
                "error",
                error.message || "Return request failed",
                actionItemId
            );
        } finally {
            setReturnLoading(false);
        }
    };

    const handleLogout = async () => {
        const success = await logoutUser();

        if (success) navigate("/login");
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatPrice = (price) => {
        return `₹${Number(price || 0).toLocaleString("en-IN")}`;
    };

    const trackingSteps = [
        "Pending",
        "Confirmed",
        "Shipped",
        "Out for Delivery",
        "Delivered"
    ];

    const currentStep = trackingSteps.indexOf(order?.orderStatus);
    const returnStatus = order?.returnRequest?.status;

    const totalRefunded = order?.items?.reduce(
        (total, item) => {
            return total + Number(item.cancellation?.refundAmount || 0);
        },
        0
    ) || 0;

    const remainingAmount = Math.max(
        0,
        Number(order?.totalAmount || 0) - totalRefunded
    );    

    return (
        <main className="profile-page">
            {actionMessage && (
                <div
                    className={`action-toast ${
                        actionMessage.type === "success"
                            ? "action-toast-success"
                            : "action-toast-error"
                    }`}
                >
                    <span>
                        {actionMessage.type === "success" ? "✓" : "!"}
                    </span>
                    <p>{actionMessage.message}</p>
                </div>
            )}            
            <Navbar user={user} />

            <div className="profile-container">
                <div className="profile-breadcrumb">
                    Home / Account / My Orders / <strong>Order Details</strong>
                </div>

                <div className="profile-heading">
                    <div>
                        <h1>Order Details</h1>
                        <p>View and manage your order</p>
                    </div>

                    <span className="profile-customer-status">
                        ● Verified Customer
                    </span>
                </div>

                <div className="profile-main-layout">
                    <ProfileNav
                        user={user}
                        activeItem="My Orders"
                        onLogout={handleLogout}
                    />

                    <section className="profile-details order-details-content">
                        {loading ? (
                            <p>Loading order details...</p>
                        ) : error ? (
                            <div className="order-details-error">
                                <p>{error}</p>
                                <button onClick={() => navigate("/profile/my-orders")}>
                                    Back to My Orders
                                </button>
                            </div>
                        ) : order ? (
                            <>
                                <div className="order-details-header">
                                    <div>
                                        <button
                                            className="order-back-link"
                                            onClick={() => navigate("/profile/my-orders")}
                                        >
                                            ← Back to My Orders
                                        </button>

                                        <h2>Order #{order._id}</h2>
                                        <p>Placed on {formatDate(order.createdAt)}</p>
                                    </div>

                                    <span className={`order-status ${order.orderStatus?.toLowerCase().replaceAll(" ", "-")}`}>
                                        {order.orderStatus}
                                    </span>
                                </div>

                                <div className="order-details-layout">
                                    <div className="order-details-left">
                                        <div className="order-details-section">
                                            <div className="order-section-heading">
                                                <h3>Order Tracking</h3>
                                                <span>{order.orderStatus}</span>
                                            </div>

                                            {order.orderStatus === "Cancelled" ? (
                                                <p className="tracking-cancelled">
                                                    This order has been cancelled.
                                                </p>
                                            ) : order.orderStatus === "Returned" ? (
                                                <p className="return-approved-message">
                                                    Your return request has been approved and this order is marked as Returned.
                                                </p>
                                            ) : (
                                                <div className="order-tracking">
                                                    {trackingSteps.map((step, index) => (
                                                        <div
                                                            className={`tracking-step ${currentStep >= index ? "completed" : ""}`}
                                                            key={step}
                                                        >
                                                            <div className="tracking-circle">
                                                                {currentStep >= index ? "✓" : ""}
                                                            </div>
                                                            <span>{step}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <div className="order-details-section">
                                            <div className="order-section-heading">
                                                <h3>Ordered Products ({order.items.length})</h3>
                                            </div>
                                            <div className="order-details-products">
                                                {order.items.map((item) => (
                                                        <div
                                                            className={`order-details-product ${
                                                                item.itemStatus === "Cancelled"
                                                                    ? "order-details-product-cancelled"
                                                                    : item.itemStatus === "Returned"
                                                                        ? "order-details-product-returned"
                                                                        : ""
                                                            }`}
                                                            key={item._id}
                                                        >
                                                        <img
                                                            src={
                                                                item.productImage
                                                                    ? item.productImage.startsWith("http")
                                                                        ? item.productImage
                                                                        : `http://localhost:5000${item.productImage}`
                                                                    : "/placeholder-product.png"
                                                            }
                                                            alt={item.productName}
                                                        />

                                                        <div className="order-details-product-info">
                                                            <h4>{item.productName}</h4>
                                                            <p>Quantity: {item.quantity}</p>
                                                            <p>Price: {formatPrice(item.finalPrice)}</p>

                                                            <strong>
                                                                Item Total: {formatPrice(item.total)}
                                                            </strong>

                                                            <div className="item-status-row">
                                                                <span>Item Status:</span>
                                                                <span className={`item-status-badge ${item.itemStatus.toLowerCase().replaceAll(" ", "-")}`}>
                                                                    {item.itemStatus}
                                                                </span>
                                                            </div>

                                                            {actionMessage?.type === "success" &&
                                                                String(actionMessage.itemId) === String(item._id) && (
                                                                    <p className="action-success-message">
                                                                        {actionMessage.message}
                                                                    </p>
                                                            )}                                                            

                                                                {item.returnRequest?.status &&
                                                                    item.returnRequest.status !== "Not Requested" && (
                                                                        <div className="item-return-details">
                                                                            <p>
                                                                                Return Status:{" "}
                                                                                <strong>{item.returnRequest.status}</strong>
                                                                            </p>

                                                                            <p>
                                                                                Return Reason:{" "}
                                                                                {item.returnRequest.reason || "-"}
                                                                            </p>

                                                                            {item.returnRequest.adminReason && (
                                                                                <p>
                                                                                    Admin Response:{" "}
                                                                                    {item.returnRequest.adminReason}
                                                                                </p>
                                                                            )}

                                                                            {item.returnRequest.requestedAt && (
                                                                                <p>
                                                                                    Requested On:{" "}
                                                                                    {formatDate(item.returnRequest.requestedAt)}
                                                                                </p>
                                                                            )}

                                                                            {item.returnRequest.completedAt && (
                                                                                <p>
                                                                                    Completed On:{" "}
                                                                                    {formatDate(item.returnRequest.completedAt)}
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                           

                                                            {["Pending", "Confirmed"].includes(item.itemStatus) && (
                                                                <button
                                                                    type="button"
                                                                    className="cancel-order-btn"
                                                                    onClick={() => {
                                                                        setSelectedItem(item);
                                                                        setCancellationReason("");
                                                                        setShowCancelModal(true);
                                                                    }}
                                                                >
                                                                    Cancel Item
                                                                </button>                                                                
                                                            )}
                                                            {item.itemStatus === "Delivered" &&
                                                                (!item.returnRequest ||
                                                                    item.returnRequest.status === "Not Requested") && (
                                                                    <button
                                                                        type="button"
                                                                        className="return-order-btn"
                                                                        onClick={() => {
                                                                            setSelectedItem(item);
                                                                            setReturnReason("");
                                                                            setShowReturnModal(true);
                                                                        }}
                                                                    >
                                                                        Return Item
                                                                    </button>
                                                                )}                                                            
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>


                                        </div>
                                    </div>

                                    <div className="order-details-right">
                                        <div className="order-details-section">
                                            <h3>Payment Summary</h3>

                                            <div className="order-price-summary">
                                                <div>
                                                    <span>Original Subtotal</span>
                                                    <strong>{formatPrice(order.originalSubtotal)}</strong>
                                                </div>
                                                <div>
                                                    <span>Offer Discount</span>
                                                    <strong>- {formatPrice(order.offerDiscount)}</strong>
                                                </div>
                                                <div>
                                                    <span>Subtotal</span>
                                                    <strong>{formatPrice(order.subtotal)}</strong>
                                                </div>

                                                {order.couponCode && (
                                                    <div>
                                                        <span>Coupon Discount</span>
                                                        <strong>- {formatPrice(order.discount)}</strong>
                                                    </div>
                                                )}

                                                <div>
                                                    <span>Delivery</span>
                                                    <strong>
                                                        {order.deliveryCharge === 0 ? "Free" : formatPrice(order.deliveryCharge)}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Original Order Total</span>
                                                    <strong>{formatPrice(order.totalAmount)}</strong>
                                                </div>

                                                {totalRefunded > 0 && (
                                                    <div>
                                                        <span>Refunded to Wallet</span>
                                                        <strong>- {formatPrice(totalRefunded)}</strong>
                                                    </div>
                                                )}

                                                <div className="order-final-total">
                                                    <span>Remaining Order Amount</span>
                                                    <strong>{formatPrice(remainingAmount)}</strong>
                                                </div>

                                                <div className="order-payment-method">
                                                    <span>Payment Method</span>
                                                    <strong>{order.paymentMethod}</strong>
                                                </div>

                                                <div>
                                                    <span>Payment Status</span>
                                                    <strong>{order.paymentStatus}</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="order-details-section">
                                            <div className="order-section-heading">
                                                <h3>Delivery Address</h3>
                                                <span className="address-type">
                                                    {order.shippingAddress?.addressType}
                                                </span>
                                            </div>

                                            <div className="order-shipping-address">
                                                <strong>{order.shippingAddress?.recipientName}</strong>
                                                <p>{order.shippingAddress?.addressLine}</p>
                                                <p>
                                                    {order.shippingAddress?.city},{" "}
                                                    {order.shippingAddress?.state} -{" "}
                                                    {order.shippingAddress?.postalCode}
                                                </p>
                                                <p>{order.shippingAddress?.country}</p>
                                                <p>{order.shippingAddress?.phone}</p>
                                            </div>
                                        </div>

                                        <div className="order-action-buttons">

                                            <button
                                                className="download-invoice-btn"
                                                onClick={handleDownloadInvoice}
                                                disabled={invoiceLoading}
                                            >
                                                {invoiceLoading ? "Downloading..." : "Download Invoice"}
                                            </button>
                                        </div>

                                        {invoiceMessage && <p className="invoice-error">{invoiceMessage}</p>}
                                
                                    </div>
                                </div>

                                    {showCancelModal && selectedItem && (
                                        <div className="cancel-modal-overlay">
                                            <div className="cancel-modal">
                                                <h3>Cancel Product?</h3>

                                                <p>
                                                    Are you sure you want to cancel{" "}
                                                    <strong>{selectedItem.productName}</strong>?
                                                </p>

                                                <label htmlFor="cancellationReason">
                                                    Cancellation Reason (Optional)
                                                </label>

                                                <textarea
                                                    id="cancellationReason"
                                                    value={cancellationReason}
                                                    onChange={(e) => setCancellationReason(e.target.value)}
                                                    placeholder="Tell us why you want to cancel..."
                                                    rows={3}
                                                />

                                                {actionMessage?.type === "error" &&
                                                    String(actionMessage.itemId) === String(selectedItem?._id) && (
                                                        <p className="action-error-message">
                                                            {actionMessage.message}
                                                        </p>
                                                )}

                                                <div className="cancel-modal-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowCancelModal(false);
                                                            setSelectedItem(null);
                                                            setCancellationReason("");
                                                            setCancelMessage("");
                                                        }}
                                                        disabled={cancelLoading}
                                                    >
                                                        Keep Product
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={handleCancelOrder}
                                                        disabled={cancelLoading}
                                                    >
                                                        {cancelLoading ? "Cancelling..." : "Confirm Cancellation"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {showReturnModal && selectedItem && (
                                        <div className="cancel-modal-overlay">
                                            <div className="cancel-modal">
                                                <h3>Return Product?</h3>

                                                <p>
                                                    Are you sure you want to request a return for{" "}
                                                    <strong>{selectedItem.productName}</strong>?
                                                </p>

                                                <label htmlFor="returnReason">Return Reason</label>

                                                <textarea
                                                    id="returnReason"
                                                    value={returnReason}
                                                    onChange={(e) => setReturnReason(e.target.value)}
                                                    placeholder="Enter your return reason..."
                                                    rows={4}
                                                />

                                                    {actionMessage?.type === "error" &&
                                                        String(actionMessage.itemId) === String(selectedItem?._id) && (
                                                            <p className="action-error-message">
                                                                {actionMessage.message}
                                                            </p>
                                                    )}
                                                <div className="cancel-modal-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowReturnModal(false);
                                                            setSelectedItem(null);
                                                            setReturnReason("");
                                                            setReturnMessage("");
                                                        }}
                                                        disabled={returnLoading}
                                                    >
                                                        Keep Product
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={handleReturnOrder}
                                                        disabled={returnLoading}
                                                    >
                                                        {returnLoading ? "Submitting..." : "Submit Return"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                            </>
                        ) : null}
                    </section>
                </div>
            </div>
        </main>
    );
}

export default OrderDetails;
