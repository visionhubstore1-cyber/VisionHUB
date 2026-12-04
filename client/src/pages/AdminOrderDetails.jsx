
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import AdminHeader from "../components/AdminHeader";
import AdminNavbar from "../components/AdminNavbar";
import "./AdminOrderDetails.css";

const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
};

const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const formatDateTime = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

function AdminOrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showStatusModal, setShowStatusModal] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState("");

    const [statusUpdating, setStatusUpdating] = useState(false);
    const [statusUpdateError, setStatusUpdateError] = useState("");

    const [returnUpdating, setReturnUpdating] = useState(false);
    const [returnUpdateError, setReturnUpdateError] = useState("");
    const [returnAdminReason, setReturnAdminReason] = useState("");
    const [selectedReturnItem, setSelectedReturnItem] = useState(null);

    useEffect(() => {
        const fetchOrderDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `http://localhost:5000/api/orders/admin/orders/${id}`,
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch order details"
                    );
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

    const getProductImage = (image) => {
        if (!image) return "";

        return image.startsWith("http")
            ? image
            : `http://localhost:5000${image}`;
    };

    const getStatusClass = (status) => {
        return status?.toLowerCase().replaceAll(" ", "-") || "pending";
    };

    const getPaymentStatusClass = (status) => {
        return status?.toLowerCase() || "pending";
    };

    const fulfillmentSteps = [
        "Pending",
        "Processing",
        "Shipped",
        "Out for Delivery",
        "Delivered"
    ];

    const getCurrentStep = (status) => {
        if (status === "Confirmed") return 1;

        return fulfillmentSteps.findIndex(
            (step) => step === status
        );
    };

    const user = order?.userId;
    const address = order?.shippingAddress;

    const totalRefunded = order?.items?.reduce(
        (total, item) => {
            return (
                total +
                Number(item.cancellation?.refundAmount || 0) +
                Number(item.returnRequest?.refundAmount || 0)
            );
        },
        0
    ) || 0;

    const remainingAmount = Math.max(
        0,
        Number(order?.totalAmount || 0) - totalRefunded
    );

    const getNextStatus = (currentStatus) => {
        const statusFlow = [
            "Pending",
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered"
        ];

        const currentIndex = statusFlow.indexOf(currentStatus);

        return statusFlow[currentIndex + 1] || "";
    };

    const handleOpenStatusModal = () => {
        setSelectedStatus("");
        setStatusUpdateError("");
        setShowStatusModal(true);
    };

    const handleUpdateStatus = async () => {
        if (!selectedStatus) return;

        try {
            setStatusUpdating(true);
            setStatusUpdateError("");

            const response = await fetch(
                `http://localhost:5000/api/orders/admin/orders/${id}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        orderStatus: selectedStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update order status"
                );
            }

            setOrder(data.order);
            setShowStatusModal(false);
            setSelectedStatus("");

        } catch (error) {
            setStatusUpdateError(error.message);
        } finally {
            setStatusUpdating(false);
        }
    };

    const handleReturnStatus = async (itemId, status) => {
        if (returnUpdating) return;

        try {
            setReturnUpdating(true);
            setReturnUpdateError("");
            setSelectedReturnItem(itemId);

            const response = await fetch(
                `http://localhost:5000/api/orders/admin/returns/${id}/returnStatus`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        itemId,
                        status,
                        adminReason: returnAdminReason
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update return status"
                );
            }

            setOrder(data.order);
            setReturnAdminReason("");

        } catch (error) {
            setReturnUpdateError(error.message);
        } finally {
            setReturnUpdating(false);
            setSelectedReturnItem(null);
        }
    };

    return (
        <div className="admin-order-details-page">

            <AdminNavbar />

            <div className="admin-order-details-layout">

                <AdminHeader />

                <main className="admin-order-details-content">

                    {loading ? (

                        <div className="admin-order-loading">
                            Loading order details...
                        </div>

                    ) : error ? (

                        <div className="admin-order-error">
                            {error}
                        </div>

                    ) : !order ? (

                        <div className="admin-order-error">
                            Order not found.
                        </div>

                    ) : (

                        <>

                            {/* Order Heading */}

                            <div className="admin-order-details-heading">

                                <div className="admin-order-heading-info">

                                    <button
                                        type="button"
                                        className="admin-order-back-button"
                                        onClick={() => navigate("/admin/orders")}
                                    >
                                        ← Back to Orders
                                    </button>

                                    <h1>Order Details</h1>

                                    <p className="admin-order-id">
                                        Order ID: #
                                        {order._id.slice(-8).toUpperCase()}
                                    </p>

                                    <p>
                                        Placed on: {formatDateTime(order.createdAt)}
                                    </p>

                                </div>

                                <div className="admin-order-details-actions">

                                    <span
                                        className={`admin-order-status-badge ${getStatusClass(order.orderStatus)}`}
                                    >
                                        {order.orderStatus === "Confirmed"
                                            ? "Processing"
                                            : order.orderStatus}
                                    </span>

                                    <button
                                        type="button"
                                        className="admin-order-invoice-button"
                                        disabled
                                    >
                                        Download Invoice
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-order-update-button"
                                        disabled={
                                            order.orderStatus === "Cancelled" ||
                                            order.orderStatus === "Delivered" ||
                                            order.orderStatus === "Returned"
                                        }
                                        onClick={handleOpenStatusModal}
                                    >
                                        Update Status
                                    </button>

                                </div>

                            </div>

                            {/* Fulfillment Pipeline */}

                            <section className="admin-order-fulfillment">

                                <div className="admin-section-heading">
                                    <div>
                                        <h2>Fulfillment Pipeline</h2>
                                        <p>Track the current order progress</p>
                                    </div>

                                    <span
                                        className={`admin-order-status-badge ${getStatusClass(order.orderStatus)}`}
                                    >
                                        {order.orderStatus === "Confirmed"
                                            ? "Processing"
                                            : order.orderStatus}
                                    </span>
                                </div>

                                {order.orderStatus === "Cancelled" ? (

                                    <div className="admin-order-cancelled-state">
                                        <span>✕</span>
                                        <div>
                                            <h3>Order Cancelled</h3>
                                            <p>
                                                This order has been cancelled.
                                            </p>
                                        </div>
                                    </div>

                                ) : order.orderStatus === "Returned" ? (

                                    <div className="admin-order-cancelled-state">
                                        <span>✓</span>
                                        <div>
                                            <h3>Order Returned</h3>
                                            <p>
                                                All eligible order items have been
                                                returned or cancelled.
                                            </p>
                                        </div>
                                    </div>

                                ) : (

                                    <div className="admin-order-timeline">

                                        {fulfillmentSteps.map((step, index) => {

                                            const currentStep = getCurrentStep(
                                                order.orderStatus
                                            );

                                            const completed = index <= currentStep;

                                            return (
                                                <div
                                                    className={`admin-order-timeline-step ${completed ? "completed" : ""}`}
                                                    key={step}
                                                >
                                                    <div className="admin-order-timeline-indicator">
                                                        {completed ? "✓" : index + 1}
                                                    </div>

                                                    <p>{step}</p>

                                                </div>
                                            );
                                        })}

                                    </div>

                                )}

                            </section>

                            {/* Main Details Grid */}

                            <div className="admin-order-details-grid">

                                {/* Left Column */}

                                <div className="admin-order-details-left">

                                    {/* Ordered Items */}

                                    <section className="admin-order-items">

                                        <div className="admin-section-heading">
                                            <div>
                                                <h2>Ordered Items</h2>
                                                <p>
                                                    {order.items?.length || 0} product(s)
                                                    in this order
                                                </p>
                                            </div>
                                        </div>

                                        <div className="admin-order-items-list">

                                            {order.items?.length > 0 ? (

                                                order.items.map((item, index) => (

                                                    <div
                                                        className="admin-order-item"
                                                        key={item._id || index}
                                                    >

                                                        <div className="admin-order-item-image">

                                                            {item.productImage ? (
                                                                <img
                                                                    src={getProductImage(
                                                                        item.productImage
                                                                    )}
                                                                    alt={item.productName}
                                                                />
                                                            ) : (
                                                                <div className="admin-order-no-image">
                                                                    No Image
                                                                </div>
                                                            )}

                                                        </div>

                                                        <div className="admin-order-item-info">

                                                            <h3>{item.productName}</h3>

                                                            <p>
                                                                Quantity: {item.quantity}
                                                            </p>

                                                            <p>
                                                                Original Price:{" "}
                                                                {formatPrice(
                                                                    item.originalPrice
                                                                )}
                                                            </p>

                                                            <p>
                                                                Final Price:{" "}
                                                                {formatPrice(
                                                                    item.finalPrice ?? item.price
                                                                )}
                                                            </p>

                                                            {Number(item.discountAmount) > 0 && (
                                                                <p className="admin-order-item-discount">
                                                                    Product Discount:{" "}
                                                                    {formatPrice(
                                                                        item.discountAmount
                                                                    )}
                                                                </p>
                                                            )}

                                                            <div className="admin-item-status-row">

                                                                <span>Item Status:</span>

                                                                <span
                                                                    className={`admin-order-status-badge ${getStatusClass(item.itemStatus || "Pending")}`}
                                                                >
                                                                    {item.itemStatus || "Pending"}
                                                                </span>

                                                            </div>

                                                            {/* Cancellation Details */}

                                                            {item.itemStatus === "Cancelled" && (

                                                                <div className="admin-item-cancellation-details">

                                                                    <p>
                                                                        <strong>
                                                                            Cancellation Reason:
                                                                        </strong>{" "}
                                                                        {item.cancellation?.reason ||
                                                                            "No reason provided"}
                                                                    </p>

                                                                    <p>
                                                                        <strong>
                                                                            Cancelled At:
                                                                        </strong>{" "}
                                                                        {formatDateTime(
                                                                            item.cancellation?.cancelledAt
                                                                        )}
                                                                    </p>

                                                                    {Number(
                                                                        item.cancellation?.refundAmount
                                                                    ) > 0 && (
                                                                        <p className="admin-item-refund-amount">
                                                                            <strong>
                                                                                Refunded Amount:
                                                                            </strong>{" "}
                                                                            {formatPrice(
                                                                                item.cancellation.refundAmount
                                                                            )}
                                                                        </p>
                                                                    )}

                                                                </div>

                                                            )}

                                                            {/* Individual Return Details */}

                                                            {item.returnRequest?.status &&
                                                                item.returnRequest.status !== "Not Requested" && (

                                                                <div className="admin-item-return-details">

                                                                    <div className="admin-item-return-heading">
                                                                        <strong>
                                                                            Return Request
                                                                        </strong>

                                                                        <span
                                                                            className={`admin-order-status-badge ${getStatusClass(item.returnRequest.status)}`}
                                                                        >
                                                                            {item.returnRequest.status}
                                                                        </span>
                                                                    </div>

                                                                    <p>
                                                                        <strong>
                                                                            Customer Reason:
                                                                        </strong>{" "}
                                                                        {item.returnRequest.reason || "-"}
                                                                    </p>

                                                                    <p>
                                                                        <strong>
                                                                            Requested At:
                                                                        </strong>{" "}
                                                                        {formatDateTime(
                                                                            item.returnRequest.requestedAt
                                                                        )}
                                                                    </p>

                                                                    {item.returnRequest.adminReason && (
                                                                        <p>
                                                                            <strong>
                                                                                Admin Response:
                                                                            </strong>{" "}
                                                                            {item.returnRequest.adminReason}
                                                                        </p>
                                                                    )}

                                                                    {item.returnRequest.reviewedAt && (
                                                                        <p>
                                                                            <strong>
                                                                                Reviewed At:
                                                                            </strong>{" "}
                                                                            {formatDateTime(
                                                                                item.returnRequest.reviewedAt
                                                                            )}
                                                                        </p>
                                                                    )}

                                                                    {item.returnRequest.completedAt && (
                                                                        <p>
                                                                            <strong>
                                                                                Completed At:
                                                                            </strong>{" "}
                                                                            {formatDateTime(
                                                                                item.returnRequest.completedAt
                                                                            )}
                                                                        </p>
                                                                    )}

                                                                    {Number(item.returnRequest.refundAmount) > 0 && (
                                                                        <p className="admin-item-refund-amount">
                                                                            <strong>
                                                                                Refunded Amount:
                                                                            </strong>{" "}
                                                                            {formatPrice(
                                                                                item.returnRequest.refundAmount
                                                                            )}
                                                                        </p>
                                                                    )}

                                                                    {item.returnRequest.status === "Requested" && (

                                                                        <div className="admin-item-return-actions">

                                                                            <label>
                                                                                Admin Response
                                                                            </label>

                                                                            <textarea
                                                                                value={
                                                                                    selectedReturnItem === item._id
                                                                                        ? returnAdminReason
                                                                                        : ""
                                                                                }
                                                                                onChange={(e) => {
                                                                                    setSelectedReturnItem(item._id);
                                                                                    setReturnAdminReason(e.target.value);
                                                                                    setReturnUpdateError("");
                                                                                }}
                                                                                placeholder="Enter approval or rejection reason..."
                                                                                rows={3}
                                                                            />

                                                                            {returnUpdateError &&
                                                                                selectedReturnItem === item._id && (
                                                                                    <p className="admin-status-error">
                                                                                        {returnUpdateError}
                                                                                    </p>
                                                                                )}

                                                                            <div className="admin-return-buttons">

                                                                                <button
                                                                                    type="button"
                                                                                    disabled={returnUpdating}
                                                                                    onClick={() =>
                                                                                        handleReturnStatus(
                                                                                            item._id,
                                                                                            "Approved"
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    {returnUpdating &&
                                                                                    selectedReturnItem === item._id
                                                                                        ? "Processing..."
                                                                                        : "Approve Return"}
                                                                                </button>

                                                                                <button
                                                                                    type="button"
                                                                                    disabled={returnUpdating}
                                                                                    onClick={() =>
                                                                                        handleReturnStatus(
                                                                                            item._id,
                                                                                            "Rejected"
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    {returnUpdating &&
                                                                                    selectedReturnItem === item._id
                                                                                        ? "Processing..."
                                                                                        : "Reject Return"}
                                                                                </button>

                                                                            </div>

                                                                        </div>

                                                                    )}

                                                                </div>

                                                            )}

                                                        </div>

                                                        <div className="admin-order-item-total">

                                                            <span>Item Total</span>

                                                            <strong>
                                                                {formatPrice(item.total)}
                                                            </strong>

                                                        </div>

                                                    </div>

                                                ))

                                            ) : (

                                                <p className="admin-order-empty">
                                                    No products found in this order.
                                                </p>

                                            )}

                                        </div>

                                    </section>

                                    {/* Price Summary */}

                                    <section className="admin-order-price-summary">

                                        <h2>Price Summary</h2>

                                        <div className="admin-price-summary-content">

                                            <div className="admin-price-row">
                                                <span>Original Subtotal</span>
                                                <strong>
                                                    {formatPrice(order.originalSubtotal)}
                                                </strong>
                                            </div>

                                            <div className="admin-price-row discount">
                                                <span>Offer Discount</span>
                                                <strong>
                                                    - {formatPrice(order.offerDiscount)}
                                                </strong>
                                            </div>

                                            <div className="admin-price-row">
                                                <span>Subtotal</span>
                                                <strong>
                                                    {formatPrice(order.subtotal)}
                                                </strong>
                                            </div>

                                            {Number(order.discount) > 0 && (
                                                <div className="admin-price-row discount">
                                                    <span>
                                                        Coupon Discount
                                                        {order.couponCode && (
                                                            <small>
                                                                ({order.couponCode})
                                                            </small>
                                                        )}
                                                    </span>

                                                    <strong>
                                                        - {formatPrice(order.discount)}
                                                    </strong>
                                                </div>
                                            )}

                                            <div className="admin-price-row">
                                                <span>Delivery Charge</span>
                                                <strong>
                                                    {Number(order.deliveryCharge) === 0
                                                        ? "FREE"
                                                        : formatPrice(order.deliveryCharge)}
                                                </strong>
                                            </div>

                                            <div className="admin-price-divider"></div>

                                            <div className="admin-price-row admin-price-final">
                                                <span>Original Final Payable Amount</span>
                                                <strong>
                                                    {formatPrice(order.totalAmount)}
                                                </strong>
                                            </div>

                                        </div>

                                    </section>

                                </div>

                                {/* Right Column */}

                                <div className="admin-order-details-right">

                                    {/* Customer Details */}

                                    <section className="admin-order-customer-details">

                                        <h2>Customer Details</h2>

                                        {user && typeof user === "object" ? (

                                            <div className="admin-customer-info">

                                                <div className="admin-customer-text">
                                                    <h3>{user.name || "Customer"}</h3>
                                                    <p>{user.email || "-"}</p>
                                                </div>

                                                <div className="admin-customer-detail-row">
                                                    <span>Phone Number</span>
                                                    <strong>{user.phone || "-"}</strong>
                                                </div>

                                            </div>

                                        ) : (

                                            <p className="admin-order-empty">
                                                Customer details unavailable.
                                            </p>

                                        )}

                                    </section>

                                    {/* Delivery Address */}

                                    <section className="admin-order-delivery-address">

                                        <h2>Delivery Address</h2>

                                        {address ? (

                                            <div className="admin-delivery-address-content">

                                                <h3>{address.recipientName}</h3>
                                                <p>{address.phone}</p>
                                                <p>{address.addressLine}</p>
                                                <p>{address.city}, {address.state}</p>
                                                <p>{address.postalCode}</p>
                                                <p>{address.country}</p>

                                                {address.addressType && (
                                                    <span className="admin-address-type">
                                                        {address.addressType}
                                                    </span>
                                                )}

                                            </div>

                                        ) : (

                                            <p className="admin-order-empty">
                                                Delivery address unavailable.
                                            </p>

                                        )}

                                    </section>

                                    {/* Payment Summary */}

                                    <section className="admin-order-payment-summary">

                                        <h2>Payment Summary</h2>

                                        <div className="admin-payment-info">

                                            <div className="admin-payment-row">
                                                <span>Payment Method</span>
                                                <strong>
                                                    {order.paymentMethod || "-"}
                                                </strong>
                                            </div>

                                            <div className="admin-payment-row">
                                                <span>Payment Status</span>

                                                <span
                                                    className={`admin-payment-status ${getPaymentStatusClass(order.paymentStatus)}`}
                                                >
                                                    {order.paymentStatus || "-"}
                                                </span>
                                            </div>

                                            <div className="admin-payment-row">
                                                <span>Original Order Total</span>
                                                <strong>
                                                    {formatPrice(order.totalAmount)}
                                                </strong>
                                            </div>

                                            {totalRefunded > 0 && (
                                                <div className="admin-payment-row admin-refunded-row">
                                                    <span>Refunded to Wallet</span>
                                                    <strong>
                                                        - {formatPrice(totalRefunded)}
                                                    </strong>
                                                </div>
                                            )}

                                            <div className="admin-payment-divider"></div>

                                            <div className="admin-payment-row admin-remaining-amount">
                                                <span>Remaining Order Amount</span>
                                                <strong>
                                                    {formatPrice(remainingAmount)}
                                                </strong>
                                            </div>

                                            {order.razorpayOrderId && (
                                                <div className="admin-payment-razorpay">
                                                    <span>Razorpay Order ID</span>
                                                    <p>{order.razorpayOrderId}</p>
                                                </div>
                                            )}

                                        </div>

                                    </section>

                                </div>

                            </div>

                        </>

                    )}

                    {/* Update Order Status Modal */}

                    {showStatusModal && order && (

                        <div className="admin-status-modal-overlay">

                            <div className="admin-status-modal">

                                <h2>Update Order Status</h2>

                                <div className="admin-status-current">
                                    <span>Current Status</span>
                                    <strong>{order.orderStatus}</strong>
                                </div>

                                <div className="admin-status-select">

                                    <label>Select New Status</label>

                                    <select
                                        value={selectedStatus}
                                        onChange={(e) =>
                                            setSelectedStatus(e.target.value)
                                        }
                                    >
                                        <option value="">Choose status</option>

                                        {getNextStatus(order.orderStatus) && (
                                            <option
                                                value={getNextStatus(order.orderStatus)}
                                            >
                                                {getNextStatus(order.orderStatus)}
                                            </option>
                                        )}

                                    </select>

                                    {statusUpdateError && (
                                        <p className="admin-status-error">
                                            {statusUpdateError}
                                        </p>
                                    )}

                                    <div className="admin-status-modal-actions">

                                        <button
                                            type="button"
                                            disabled={statusUpdating}
                                            onClick={() =>
                                                setShowStatusModal(false)
                                            }
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            disabled={
                                                !selectedStatus || statusUpdating
                                            }
                                            onClick={handleUpdateStatus}
                                        >
                                            {statusUpdating
                                                ? "Updating..."
                                                : "Update Status"}
                                        </button>

                                    </div>

                                </div>

                            </div>

                        </div>

                    )}

                </main>

            </div>

        </div>
    );
}

export default AdminOrderDetails;

