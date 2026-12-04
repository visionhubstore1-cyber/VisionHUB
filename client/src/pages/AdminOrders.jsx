
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import AdminHeader from "../components/AdminHeader";
import AdminNavbar from "../components/AdminNavbar";
import "./AdminOrders.css";

const API_URL = "http://localhost:5000/api";

function AdminOrders() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [summary, setSummary] = useState({
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0
    });

    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("latest");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [returnRequests, setReturnRequests] = useState([]);
    const [returnLoading, setReturnLoading] = useState(false);
    const [returnError, setReturnError] = useState("");
   

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled",
            "Returned"
        ];

        const params = new URLSearchParams({
            page: String(page),
            limit: "10",
            search: search.trim(),
            sort: ["latest", "oldest"].includes(sort) ? sort : "latest",
            status: allowedStatuses.includes(sort) ? sort : ""
        });   

            const response = await fetch(
                `${API_URL}/orders/admin/orders/all?${params.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch orders");
            }

            setOrders(data.orders || []);

            setSummary(data.summary || {
                totalOrders: 0,
                pendingOrders: 0,
                deliveredOrders: 0,
                cancelledOrders: 0
            });

            setTotalPages(data.pagination?.totalPages || 1);

        } catch (error) {
            setError(error.message);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, [page, search, sort]);

    const fetchReturnRequests = useCallback(async () => {
        try {
            setReturnLoading(true);
            setReturnError("");

            const response = await fetch(
                `${API_URL}/orders/admin/returns`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch return requests");
            }

            setReturnRequests(data.returnRequests || []);

        } catch (error) {
            setReturnError(error.message);
            setReturnRequests([]);
        } finally {
            setReturnLoading(false);
        }
    }, []);    

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        fetchReturnRequests();
    }, [fetchReturnRequests]);    

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatPrice = (price) => {
        return `₹${Number(price || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const getStatusClass = (orderStatus) => {
        return orderStatus.toLowerCase().replaceAll(" ", "-");
    };

    const displayRows = orders.flatMap(order => {
        if (sort === "Returned" || sort === "Cancelled") {
            return (order.matchingItems || []).map(item => ({
                order,
                item
            }));
        }

        return [{
            order,
            item: null
        }];
    });    

    const handleClear = () => {
        setSearch("");
        setSort("latest");
        setPage(1);
    };

    return (
        <div className="admin-orders-page">
            <AdminNavbar />

            <div className="admin-orders-layout">
                <AdminHeader />

                <main className="admin-orders-content">
                    <div className="admin-orders-heading">
                        <h1>Orders Management</h1>
                        <p>Manage and track customer eyewear orders.</p>
                    </div>

                          

                    <section className="admin-orders-summary">
                        <div className="admin-orders-summary-card">
                            <p>Total Orders</p>
                            <h2>{loading ? "..." : summary.totalOrders}</h2>
                        </div>

                        <div className="admin-orders-summary-card">
                            <p>Pending Orders</p>
                            <h2>{loading ? "..." : summary.pendingOrders}</h2>
                        </div>

                        <div className="admin-orders-summary-card">
                            <p>Delivered Orders</p>
                            <h2>{loading ? "..." : summary.deliveredOrders}</h2>
                        </div>
                    </section>

                    <section className="admin-orders-toolbar">
                        <input
                            type="text"
                            placeholder="Search Order ID or Customer..."
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />

                        <select
                            value={sort}
                            onChange={e => {
                                setSort(e.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="latest">Latest</option>
                            <option value="oldest">Oldest</option>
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
                    </section>

                    {error && (
                        <p className="admin-orders-error">{error}</p>
                    )}

                    <section className="admin-orders-table-section">
                        <div className="admin-orders-table-wrapper">
                            <table className="admin-orders-table">
                                <thead>
                                    <tr>
                                        <th>ORDER ID</th>
                                        <th>DATE</th>
                                        <th>CUSTOMER</th>
                                        <th>ITEMS</th>
                                        <th>TOTAL</th>
                                        <th>PAYMENT</th>
                                        <th>STATUS</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="8">Loading orders...</td>
                                        </tr>
                                    ) : orders.length === 0 ? (
                                        <tr>
                                            <td colSpan="8">No orders found</td>
                                        </tr>
                                    ) : (
                                    displayRows.map(({ order, item }) => (
                                        <tr key={item ? `${order._id}-${item._id}` : order._id}>
                                            <td>#{order._id.toUpperCase()}</td>

                                            <td>{formatDate(order.createdAt)}</td>

                                            <td>
                                                <div className="admin-order-customer">
                                                    <strong>{order.userId?.name || "Unknown"}</strong>
                                                    <span>{order.userId?.email || "—"}</span>
                                                </div>
                                            </td>

                                            <td>
                                                {item ? (
                                                    <div className="admin-order-customer">
                                                        <strong>{item.productName}</strong>
                                                        <span>Quantity: {item.quantity}</span>
                                                    </div>
                                                ) : (
                                                    order.items?.length || 0
                                                )}
                                            </td>

                                            <td>
                                                {formatPrice(item ? item.total : order.totalAmount)}
                                            </td>

                                            <td>
                                                <div className="admin-order-payment">
                                                    <strong>{order.paymentMethod}</strong>
                                                    <span>{order.paymentStatus}</span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className={`admin-order-status ${getStatusClass(item ? item.itemStatus : order.orderStatus)}`}>
                                                    {item ? item.itemStatus : order.orderStatus}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="admin-order-view-btn"
                                                    onClick={() => navigate(`/admin/orders/${order._id}`)}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {!loading && orders.length > 0 && (
                            <div className="admin-orders-pagination">
                                <p>
                                    Page {page} of {totalPages}
                                </p>

                                <div>
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() => setPage(previous => previous - 1)}
                                    >
                                        Previous
                                    </button>

                                    <button
                                        type="button"
                                        disabled={page >= totalPages}
                                        onClick={() => setPage(previous => previous + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                    <section className="admin-return-requests">
                        <div className="admin-return-heading">
                            <h2>Return Requests</h2>
                            <p>Review customer product return requests.</p>
                        </div>

                        {returnError && (
                            <p className="admin-orders-error">{returnError}</p>
                        )}

                        {returnLoading ? (
                            <p>Loading return requests...</p>
                        ) : returnRequests.length === 0 ? (
                            <p>No return requests found.</p>
                        ) : (
                            <div className="admin-orders-table-wrapper">
                                <table className="admin-orders-table">
                                    <thead>
                                        <tr>
                                            <th>ORDER ID</th>
                                            <th>DATE</th>
                                            <th>CUSTOMER</th>
                                            <th>RETURN REASON</th>
                                            <th>RETURN STATUS</th>
                                            <th>ACTION</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {returnRequests.map(request => (
                                            <tr key={`${request.orderId}-${request.item._id}`}>
                                                <td>#{request.orderId.toUpperCase()}</td>

                                                <td>{formatDate(request.item.returnRequest?.requestedAt)}</td>

                                                <td>
                                                    <div className="admin-order-customer">
                                                        <strong>{request.customer?.name || "Unknown"}</strong>
                                                        <span>{request.customer?.email || "—"}</span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="admin-order-customer">
                                                        <strong>{request.item.productName}</strong>
                                                        <span>Quantity: {request.item.quantity}</span>
                                                        <span>{request.item.returnRequest?.reason || "—"}</span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className={`admin-order-status ${getStatusClass(request.item.returnRequest?.status || "")}`}>
                                                        {request.item.returnRequest?.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="admin-order-view-btn"
                                                        onClick={() => navigate(`/admin/orders/${request.orderId}`)}
                                                    >
                                                        Review
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </main>
            </div>
        </div>
    );
}

export default AdminOrders;
