
import { useEffect, useState, useContext } from "react";
import { useNavigate, useSearchParams } from "react-router";
import Navbar from "../components/navbar";
import ProfileNav from "../components/profileNav";
import authContext from "../Context/authContext";
import "./MyOrders.css";
import "./profile.css";

function MyOrders() {
    const { user, logoutUser } = useContext(authContext);
    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchInput, setSearchInput] = useState(
        searchParams.get("search") || ""
    );

    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "latest";
    const status = searchParams.get("status") || "";

    const currentPage = Math.max(
        Number.parseInt(searchParams.get("page"), 10) || 1,
        1
    );

    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalOrders: 0
    });

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            const trimmedSearch = searchInput.trim();

            if (trimmedSearch === search) return;

            const params = new URLSearchParams(searchParams);

            if (trimmedSearch) {
                params.set("search", trimmedSearch);
            } else {
                params.delete("search");
            }

            params.delete("page");

            setSearchParams(params, { replace: true });

        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };

    }, [searchInput, search, searchParams, setSearchParams]);

    useEffect(() => {
        let cancelled = false;

        const fetchMyOrders = async () => {
            try {
                setLoading(true);
                setError("");

                const params = new URLSearchParams({
                    page: String(currentPage),
                    limit: "2",
                    search: search.trim(),
                    sort,
                    status
                });

                const response = await fetch(
                    `http://localhost:5000/api/orders/my-orders?${params.toString()}`,
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch orders"
                    );
                }

                if (cancelled) return;

                setOrders(data.orders || []);

                setPagination(data.pagination || {
                    currentPage: 1,
                    totalPages: 1,
                    totalOrders: 0
                });

            } catch (error) {
                if (cancelled) return;

                setError(error.message);
                setOrders([]);

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchMyOrders();

        return () => {
            cancelled = true;
        };

    }, [currentPage, search, sort, status]);

    const handleSortChange = (value) => {
        const params = new URLSearchParams(searchParams);

        if (value === "latest") {
            params.delete("sort");
        } else {
            params.set("sort", value);
        }

        params.delete("page");

        setSearchParams(params);
    };

    const handleStatusChange = (value) => {
        const params = new URLSearchParams(searchParams);

        if (value) {
            params.set("status", value);
        } else {
            params.delete("status");
        }

        params.delete("page");

        setSearchParams(params);
    };

    const handlePageChange = (page) => {
        const params = new URLSearchParams(searchParams);

        if (page <= 1) {
            params.delete("page");
        } else {
            params.set("page", String(page));
        }

        setSearchParams(params);
    };

    const handleClear = () => {
        setSearchInput("");
        setSearchParams(new URLSearchParams(), {
            replace: true
        });
    };

    const handleLogout = async () => {
        const success = await logoutUser();

        if (success) {
            navigate("/login");
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <main className="profile-page">
            <Navbar user={user} />

            <div className="profile-container">

                <div className="profile-breadcrumb">
                    Home / Account / <strong>My Orders</strong>
                </div>

                <div className="profile-heading">
                    <div>
                        <div className="orders-title-row">
                            <h1>My Orders</h1>

                            <span className="orders-count-inline">
                                {pagination.totalOrders} Orders
                            </span>
                        </div>

                        <p>View and manage all your orders</p>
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

                    <section className="profile-details">

                        <div className="my-orders-toolbar">

                            <input
                                type="text"
                                placeholder="Search by Order ID..."
                                value={searchInput}
                                onChange={e => {
                                    setSearchInput(e.target.value);
                                }}
                            />

                            <select
                                value={sort}
                                onChange={e => {
                                    handleSortChange(e.target.value);
                                }}
                            >
                                <option value="latest">Latest</option>
                                <option value="oldest">Oldest</option>
                            </select>

                            <select
                                value={status}
                                onChange={e => {
                                    handleStatusChange(e.target.value);
                                }}
                            >
                                <option value="">All Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Shipped">Shipped</option>
                                <option value="Out for Delivery">Out for Delivery</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                                <option value="Returned">Returned</option>
                            </select>

                            <button
                                type="button"
                                onClick={handleClear}
                            >
                                Clear
                            </button>

                        </div>

                        {loading ? (
                            <p>Loading your orders...</p>
                        ) : error ? (
                            <p>{error}</p>
                        ) : orders.length === 0 ? (
                            <p>
                                {search || searchInput || status
                                    ? "No matching orders found."
                                    : "You haven't placed any orders yet."}
                            </p>
                        ) : (
                            <div className="orders-list">

                                {orders.map(order => (
                                    <div
                                        className="order-card"
                                        key={order._id}
                                    >
                                        <div className="order-card-header">
                                            <div>
                                                <p>Order Date</p>
                                                <strong>
                                                    {formatDate(order.createdAt)}
                                                </strong>
                                            </div>

                                            <div>
                                                <p>Order ID</p>
                                                <strong>
                                                    {order._id}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="order-card-products">

                                            {order.items.map((item, index) => (
                                                <div
                                                    className="order-product"
                                                    key={index}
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

                                                    <div className="order-product-info">
                                                        <p>{item.productName}</p>

                                                        <span>
                                                            Quantity: {item.quantity}
                                                        </span>

                                                        <strong>
                                                            ₹{item.finalPrice}
                                                        </strong>

                                                        <span className={`order-status ${(status === "Returned" || status === "Cancelled" ? status : order.orderStatus)?.toLowerCase().replaceAll(" ", "-")}`}>
                                                            {status === "Returned" || status === "Cancelled"
                                                                ? status
                                                                : order.orderStatus}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}

                                        </div>

                                        <div className="order-card-actions">

                                            <span className={`order-status ${order.orderStatus?.toLowerCase().replaceAll(" ", "-")}`}>
                                                {order.orderStatus}
                                            </span>

                                            <p>
                                                Payment: {order.paymentMethod}
                                            </p>

                                            <p>
                                                Payment Status: {order.paymentStatus}
                                            </p>

                                            <h3>
                                                Total: ₹{order.totalAmount}
                                            </h3>

                                            <button
                                                onClick={() => navigate(`/profile/my-orders/${order._id}`)}
                                            >
                                                View Order Details →
                                            </button>

                                        </div>

                                    </div>
                                ))}

                            </div>
                        )}

                        {pagination.totalPages > 1 && (
                            <div className="orders-pagination">

                                <button
                                    disabled={currentPage === 1 || loading}
                                    onClick={() => handlePageChange(currentPage - 1)}
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {currentPage} of {pagination.totalPages}
                                </span>

                                <button
                                    disabled={
                                        currentPage >= pagination.totalPages || loading
                                    }
                                    onClick={() => handlePageChange(currentPage + 1)}
                                >
                                    Next
                                </button>

                            </div>
                        )}

                    </section>
                </div>
            </div>
        </main>
    );
}

export default MyOrders;
