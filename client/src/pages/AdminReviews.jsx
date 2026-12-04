
import { useEffect, useState } from "react";
import AdminHeader from "../components/AdminHeader";
import AdminNavbar from "../components/AdminNavbar";
import "./AdminReviews.css";

function AdminReviews() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState("");
    const [deleteReviewId, setDeleteReviewId] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");
    const [actionError, setActionError] = useState("");

    const fetchReviews = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                "http://localhost:5000/api/reviews/admin",
                {
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch reviews");
            }

            setReviews(data.reviews || []);

        } catch (error) {
            setError(error.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, []);

    const handleStatusChange = async (reviewId, status) => {
        try {
            setActionLoading(reviewId);
            setSuccessMessage("");
            setActionError("");

            const response = await fetch(
                `http://localhost:5000/api/reviews/admin/${reviewId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update review");
            }

            setReviews((prevReviews) =>
                prevReviews.map((review) =>
                    review._id === reviewId
                        ? { ...review, status: data.review.status }
                        : review
                )
            );

            setSuccessMessage(data.message);

        } catch (error) {
            setActionError(error.message || "Failed to update review");
        } finally {
            setActionLoading("");
        }
    };

    const handleDeleteReview = async (reviewId) => {
        try {
            setActionLoading(reviewId);
            setSuccessMessage("");
            setActionError("");

            const response = await fetch(
                `http://localhost:5000/api/reviews/admin/${reviewId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete review");
            }

            setReviews((prevReviews) =>
                prevReviews.filter((review) => review._id !== reviewId)
            );

            setDeleteReviewId(null);
            setSuccessMessage(data.message);

        } catch (error) {
            setActionError(error.message || "Failed to delete review");
        } finally {
            setActionLoading("");
        }
    };

    if (loading) {
        return (
            <div className="admin-reviews-page">
                <AdminNavbar />

                <div className="admin-reviews-layout">
                    <AdminHeader />

                    <main className="admin-reviews-content">
                        <p>Loading reviews...</p>
                    </main>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-reviews-page">
                <AdminNavbar />

                <div className="admin-reviews-layout">
                    <AdminHeader />

                    <main className="admin-reviews-content">
                        <div className="admin-reviews-heading">
                            <h1>Reviews Management</h1>
                        </div>

                        <p className="admin-review-error">{error}</p>

                        <button
                            type="button"
                            className="admin-review-retry"
                            onClick={fetchReviews}
                        >
                            Try Again
                        </button>
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-reviews-page">
            <AdminNavbar />

            <div className="admin-reviews-layout">
                <AdminHeader />

                <main className="admin-reviews-content">

                    <div className="admin-reviews-heading">
                        <div>
                            <h1>Reviews Management</h1>
                            <p>Manage customer product reviews</p>
                        </div>

                        <div className="admin-review-total">
                            Total Reviews: {reviews.length}
                        </div>
                    </div>

                    {successMessage && (
                        <p className="admin-review-success">
                            {successMessage}
                        </p>
                    )}

                    {actionError && (
                        <p className="admin-review-error">
                            {actionError}
                        </p>
                    )}

                    {reviews.length === 0 ? (
                        <div className="admin-no-reviews">
                            <h3>No reviews found</h3>
                            <p>Customer reviews will appear here.</p>
                        </div>
                    ) : (
                        <div className="admin-reviews-table-wrapper">
                            <table className="admin-reviews-table">

                                <thead>
                                    <tr>
                                        <th>PRODUCT</th>
                                        <th>RATING</th>
                                        <th>REVIEW</th>
                                        <th>STATUS</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {reviews.map((review) => (
                                        <tr key={review._id}>

                                            <td className="admin-review-product">
                                                {review.productId?.name || "Product unavailable"}
                                            </td>

                                            <td>
                                                <div className="admin-review-rating-cell">
                                                    <span className="admin-review-rating">
                                                        {"★".repeat(review.rating)}
                                                        {"☆".repeat(5 - review.rating)}
                                                    </span>

                                                    <span className="admin-review-rating-number">
                                                        {review.rating}/5
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="admin-review-comment">
                                                {review.comment}
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-review-status ${review.status.toLowerCase()}`}
                                                >
                                                    {review.status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="admin-review-actions">

                                                    {review.status !== "Visible" ? (
                                                        <button
                                                            type="button"
                                                            className="admin-review-show"
                                                            disabled={actionLoading === review._id}
                                                            onClick={() =>
                                                                handleStatusChange(review._id, "Visible")
                                                            }
                                                        >
                                                            {actionLoading === review._id
                                                                ? "Please wait..."
                                                                : "Show"}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="admin-review-hide"
                                                            disabled={actionLoading === review._id}
                                                            onClick={() =>
                                                                handleStatusChange(review._id, "Hidden")
                                                            }
                                                        >
                                                            {actionLoading === review._id
                                                                ? "Please wait..."
                                                                : "Hide"}
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        className="admin-review-delete"
                                                        disabled={actionLoading === review._id}
                                                        onClick={() =>
                                                            setDeleteReviewId(review._id)
                                                        }
                                                    >
                                                        Delete
                                                    </button>

                                                </div>

                                                {deleteReviewId === review._id && (
                                                    <div className="admin-review-delete-confirm">
                                                        <p>
                                                            Delete this review permanently?
                                                        </p>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDeleteReview(review._id)
                                                            }
                                                            disabled={actionLoading === review._id}
                                                        >
                                                            Confirm
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDeleteReviewId(null)
                                                            }
                                                            disabled={actionLoading === review._id}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                )}
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    )}

                </main>
            </div>
        </div>
    );
}

export default AdminReviews;
