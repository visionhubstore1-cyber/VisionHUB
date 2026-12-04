
import { useLocation, useNavigate } from "react-router";
import { useState } from "react";
import Navbar from "../components/navbar";
import "./orderSuccess.css";

function OrderSuccess() {
    const location = useLocation();
    const navigate = useNavigate();
    const [invoiceLoading, setInvoiceLoading] = useState(false);
    const [invoiceMessage, setInvoiceMessage] = useState("");    

    const order = location.state?.order;
    const isRefunded = order?.paymentStatus === "Refunded";

    if (!order) {
        return (
            <>
                <Navbar />
                <div className="order-success-empty">
                    <h2>Order details not found</h2>
                    <button onClick={() => navigate("/products")}>
                        Continue Shopping
                    </button>
                </div>
            </>
        );
    }

    const formatPrice = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    const formatDate = (date) =>
        new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
        
        const getImageUrl = (image) => {
            if (!image) return "";

            if (image.startsWith("http")) {
                return image;
            }

            return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
        };

        const handleDownloadInvoice = async () => {
            if (invoiceLoading) return;

            try {
                setInvoiceLoading(true);
                setInvoiceMessage("");

                const response = await fetch(
                    `http://localhost:5000/api/invoices/${order._id}`,
                    {
                        method: "GET",
                        credentials: "include"
                    }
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
    const address = order.shippingAddress;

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
                    <div className="success-icon">
                        {isRefunded ? "✓" : "✓"}
                    </div>

                    <h1>
                        {isRefunded
                            ? "Payment Refunded to Wallet"
                            : "Thank You for Your Order!"}
                    </h1>

                    <p>
                        {isRefunded
                            ? "This order was cancelled. The full payment amount has been credited to your VisionHUB Wallet."
                            : "Your order has been placed successfully. We will process your order soon."}
                    </p>
                                        <div className="success-order-id">
                        <strong>ORDER ID:</strong>
                        <span>#{order._id}</span>
                    </div>

                    <div className="order-info-cards">

                        <div className="order-info-card">
                            <h4>ORDER DATE</h4>
                            <p>{formatDate(order.createdAt)}</p>
                        </div>

                        <div className="order-info-card">
                            <h4>PAYMENT MODE</h4>
                            <p>{order.paymentMethod}</p>
                            <span>{order.paymentStatus}</span>
                        </div>

                        <div className="order-info-card">
                            <h4>DELIVERING TO</h4>
                            <p>{address.recipientName}</p>
                            <span>
                                {address.addressLine}, {address.city},
                                {address.state} - {address.postalCode}
                            </span>
                        </div>

                    </div>

                    <div className="purchased-products">

                        <h2>Purchased Eyewear ({order.items.length})</h2>

{order.items.map((item, index) => {
    console.log(item.productImage);

    return (
        <div className="success-product" key={index}>
            <img
                src={getImageUrl(item.productImage)}
                alt={item.productName}
                className="success-product-image"
            />

            <div className="success-product-info">
                <h3>{item.productName}</h3>
                <span>Qty: {item.quantity}</span>
            </div>

            <strong>{formatPrice(item.total)}</strong>
        </div>
    );
})}         
                    </div>

                    <div className="success-price-summary">

                        <div>
                            <span>Original Subtotal</span>
                            <span>{formatPrice(order.originalSubtotal)}</span>
                        </div>

                        <div>
                            <span>Offer Discount</span>
                            <span>- {formatPrice(order.offerDiscount)}</span>
                        </div>

                        <div>
                            <span>Coupon Discount</span>
                            <span>- {formatPrice(order.discount)}</span>
                        </div>

                        <div>
                            <span>Shipping</span>
                            <span>
                                {order.deliveryCharge === 0
                                    ? "Free"
                                    : formatPrice(order.deliveryCharge)}
                            </span>
                        </div>

                        <div className="success-total">
                            <strong>Total Amount</strong>
                            <strong>{formatPrice(order.totalAmount)}</strong>
                        </div>

                    </div>

                    <div className="success-status">
                        <p>Order Status: <strong>{order.orderStatus}</strong></p>
                        <p>Payment Status: <strong>{order.paymentStatus}</strong></p>
                    </div>

                    <div className="success-buttons">

                        <button
                            onClick={handleDownloadInvoice}
                            disabled={invoiceLoading}
                        >
                            {invoiceLoading ? "Downloading..." : "Download Invoice"}
                        </button>

                        <button onClick={() => navigate("/products")}>
                            Continue Shopping
                        </button>

                        <button onClick={() => navigate("/profile/my-orders")}>
                            View My Orders
                        </button>

                    </div>

                    {invoiceMessage && (
                        <p className="invoice-error">{invoiceMessage}</p>
                    )}                    
                </section>
            </div>
        </>
    );
}

export default OrderSuccess;
