
import { useParams, useNavigate, useSearchParams } from "react-router";
import { useEffect, useState, useContext } from "react";
import Navbar from "../components/navbar";
import authContext from "../Context/authContext";
import cartContext from "../Context/cartContext";
import "./productDetails.css";

function ProductDetails() {
    const { id } = useParams();
    const { user } = useContext(authContext);

    const {
        setCartCount,
        addToWishlist,
        removeFromWishlist,
        isInWishlist
    } = useContext(cartContext);

    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [selectedImage, setSelectedImage] = useState("");
    const [isZoomed, setIsZoomed] = useState(false);
    const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
    const [selectedVariant, setSelectedVariant] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [isAddingToCart, setIsAddingToCart] = useState(false);
    const [error, setError] = useState("");

    const [reviews, setReviews] = useState([]);
    const [averageRating, setAverageRating] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);
    const [totalReviewPages, setTotalReviewPages] = useState(1);
    const [reviewLoading, setReviewLoading] = useState(false);
    const [canReview, setCanReview] = useState(false);
    const [myReview, setMyReview] = useState(null);
    const [reviewEligibilityLoading, setReviewEligibilityLoading] = useState(false);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [reviewOrderId, setReviewOrderId] = useState(null);
    const [reviewMessage, setReviewMessage] = useState("");
    const [reviewError, setReviewError] = useState("");
    const [reviewSubmitting, setReviewSubmitting] = useState(false);

    const [cartMessage, setCartMessage] = useState("");
    const [messageType, setMessageType] = useState("");
    const [showLoginModal, setShowLoginModal] = useState(false);

    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const reviewPage = Math.max(
        Number.parseInt(searchParams.get("reviewPage"), 10) || 1,
        1
    );

    const handleReviewPageChange = (page) => {
        const params = new URLSearchParams(searchParams);

        if (page <= 1) {
            params.delete("reviewPage");
        } else {
            params.set("reviewPage", String(page));
        }

        setSearchParams(params);
    };

    const fetchProductReviews = async () => {
        try {
            setReviewLoading(true);

            const response = await fetch(
                `http://localhost:5000/api/reviews/product/${id}?page=${reviewPage}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch reviews");
            }

            setReviews(data.reviews || []);
            setAverageRating(data.averageRating || 0);
            setTotalReviews(data.totalReviews || 0);
            setTotalReviewPages(data.totalPages || 1);
        } catch (error) {
            setReviews([]);
            setAverageRating(0);
            setTotalReviews(0);
            setTotalReviewPages(1);
        } finally {
            setReviewLoading(false);
        }
    };

    const handleReviewSubmit = async () => {
        setReviewMessage("");
        setReviewError("");

        if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
            setReviewError("Please select a valid rating");
            return;
        }

        if (reviewComment.trim().length < 3) {
            setReviewError("Review must contain at least 3 characters");
            return;
        }

        if (reviewComment.trim().length > 500) {
            setReviewError("Review cannot exceed 500 characters");
            return;
        }

        if (!myReview && !reviewOrderId) {
            setReviewError("Eligible delivered order not found");
            return;
        }

        if (reviewSubmitting) return;

        try {
            setReviewSubmitting(true);

            const isEditing = Boolean(myReview);

            const response = await fetch(
                isEditing
                    ? `http://localhost:5000/api/reviews/${myReview._id}`
                    : "http://localhost:5000/api/reviews",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        orderId: isEditing
                            ? myReview.orderId?._id || myReview.orderId
                            : reviewOrderId,
                        productId: id,
                        rating: reviewRating,
                        comment: reviewComment.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to submit review");
            }

            setMyReview(data.review);
            setReviewComment(data.review.comment);
            setReviewRating(data.review.rating);
            setReviewMessage(
                isEditing
                    ? "Review updated successfully"
                    : "Review submitted successfully. It will appear after admin approval."
            );

            await fetchProductReviews();
        } catch (error) {
            setReviewError(error.message || "Failed to submit review");
        } finally {
            setReviewSubmitting(false);
        }
    };

    useEffect(() => {
        fetchProductReviews();
    }, [id, reviewPage]);

    useEffect(() => {
        const fetchMyReview = async () => {
            if (!user) {
                setCanReview(false);
                setMyReview(null);
                setReviewOrderId(null);
                setReviewRating(5);
                setReviewComment("");
                setReviewEligibilityLoading(false);
                return;
            }

            try {
                setReviewEligibilityLoading(true);

                const response = await fetch(
                    `http://localhost:5000/api/reviews/product/${id}/my-review`,
                    {
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch review details");
                }

                setCanReview(data.canReview);
                setMyReview(data.myReview);
                setReviewOrderId(data.orderId);
                setReviewRating(data.myReview?.rating || 5);
                setReviewComment(data.myReview?.comment || "");
            } catch (error) {
                setCanReview(false);
                setMyReview(null);
                setReviewOrderId(null);
            } finally {
                setReviewEligibilityLoading(false);
            }
        };

        fetchMyReview();
    }, [id, user]);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `http://localhost:5000/api/products/${id}`,
                    {
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    setError(data.message || "Product not found");
                    return;
                }

                const productData = data.product || data;

                setRelatedProducts([]);
                setProduct(productData);

                if (productData.images?.length > 0) {
                    setSelectedImage(productData.images[0]);
                }

                const availableVariant = productData.variants?.find(
                    variant => variant.isActive && variant.stock > 0
                );

                setSelectedVariant(availableVariant || null);
                setQuantity(1);
            } catch (error) {
                setError("Something went wrong. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    useEffect(() => {
        const fetchRelatedProducts = async () => {
            const categoryId =
                typeof product?.categoryId === "object"
                    ? product.categoryId?._id
                    : product?.categoryId;

            if (!categoryId || !product?._id) return;

            try {
                const response = await fetch(
                    `http://localhost:5000/api/products?categoryId=${categoryId}&limit=5`,
                    {
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok || !Array.isArray(data.products)) {
                    setRelatedProducts([]);
                    return;
                }

                const filteredProducts = data.products.filter(
                    item => item._id !== product._id
                );

                setRelatedProducts(filteredProducts.slice(0, 4));
            } catch (error) {
                setRelatedProducts([]);
            }
        };

        fetchRelatedProducts();
    }, [product]);

    useEffect(() => {
        if (!cartMessage || messageType !== "success") return;

        const timer = setTimeout(() => {
            setCartMessage("");
            setMessageType("");
        }, 1000);

        return () => clearTimeout(timer);
    }, [cartMessage, messageType]);

    const getImageUrl = (image) => {
        if (!image) return "";

        if (image.startsWith("http")) {
            return image;
        }

        return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
    };

    const handleImageMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();

        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        setZoomPosition({ x, y });
    };

    const handleVariantChange = (variant) => {
        setSelectedVariant(variant);
        setQuantity(1);
    };

    const increaseQuantity = () => {
        if (selectedVariant && quantity < selectedVariant.stock) {
            setQuantity(prev => prev + 1);
        }
    };

    const decreaseQuantity = () => {
        if (quantity > 1) {
            setQuantity(prev => prev - 1);
        }
    };

    const handleAddToCart = async () => {
        if (!user) {
            setShowLoginModal(true);
            return;
        }

        if (!selectedVariant || !selectedVariant.isActive) {
            setMessageType("error");
            setCartMessage("Please select an available variant");
            return;
        }

        if (isAddingToCart) return;

        try {
            setIsAddingToCart(true);

            const response = await fetch(
                "http://localhost:5000/api/cart/add",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        productId: product._id,
                        variantId: selectedVariant._id,
                        quantity
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessageType("error");
                setCartMessage(data.message || "Unable to add product to cart");
                return;
            }

            setCartCount(prev => prev + quantity);

            const cartResponse = await fetch(
                "http://localhost:5000/api/cart",
                {
                    credentials: "include"
                }
            );

            if (cartResponse.ok) {
                const cartData = await cartResponse.json();
                setCartCount(cartData.totalItems);
            }

            setMessageType("success");
            setCartMessage("Product added to cart successfully");
        } catch (error) {
            setMessageType("error");
            setCartMessage("Something went wrong. Please try again.");
        } finally {
            setIsAddingToCart(false);
        }
    };

    const handleWishlist = async () => {
        if (isInWishlist(product._id)) {
            const data = await removeFromWishlist(product._id);

            if (data.message === "Product removed from wishlist") {
                setCartMessage(data.message);
                setMessageType("success");
            } else {
                setCartMessage(data.message || "Failed to remove from wishlist");
                setMessageType("error");
            }
        } else {
            const data = await addToWishlist(product._id);

            if (data.message === "Product added to wishlist successfully") {
                setCartMessage(data.message);
                setMessageType("success");
            } else {
                setCartMessage(data.message || "Failed to add to wishlist");
                setMessageType("error");
            }
        }
    };

    const hasImages = product?.images?.length > 0;
    const hasVariants = product?.variants?.length > 0;

    const isAvailable =
        selectedVariant &&
        selectedVariant.isActive &&
        selectedVariant.stock > 0;

    const handleBuyNow = () => {
        if (!user) {
            setShowLoginModal(true);
            return;
        }

        if (!isAvailable) return;

        navigate("/checkout", {
            state: {
                checkoutType: "BuyNow",
                productId: product._id,
                variantId: selectedVariant._id,
                quantity,
                checkoutSessionId: crypto.randomUUID()
            }
        });
    };

    if (loading) {
        return (
            <div className="product-details-page">
                <Navbar user={user} />
                <p className="details-message">Loading product...</p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="product-details-page">
                <Navbar user={user} />
                <p className="details-message">
                    {error || "Product not found"}
                </p>
            </div>
        );
    }

    return (
        <div className="product-details-page">
            <Navbar user={user} />

            <div className="product-details-container">
                <div className="product-details-images">
                    <div className="product-thumbnail-list">
                        {product.images?.map((image, index) => (
                            <button
                                type="button"
                                key={index}
                                className={`product-thumbnail ${
                                    selectedImage === image ? "active" : ""
                                }`}
                                onClick={() => setSelectedImage(image)}
                            >
                                <img
                                    src={getImageUrl(image)}
                                    alt={`${product.name} ${index + 1}`}
                                />
                            </button>
                        ))}
                    </div>

                    <div
                        className={`product-main-image ${
                            isZoomed ? "zoom-active" : ""
                        }`}
                        onMouseEnter={() => setIsZoomed(true)}
                        onMouseLeave={() => setIsZoomed(false)}
                        onMouseMove={handleImageMouseMove}
                    >
                        {hasImages ? (
                            <img
                                src={getImageUrl(
                                    selectedImage || product.images[0]
                                )}
                                alt={product.name}
                                style={{
                                    transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                                    transform: isZoomed
                                        ? "scale(2)"
                                        : "scale(1)"
                                }}
                            />
                        ) : (
                            <div className="no-product-image">
                                No Image Available
                            </div>
                        )}
                    </div>
                </div>

                <div className="product-details-info">
                    <p className="product-details-category">
                        {product.categoryId?.name || "Eyewear"}
                    </p>

                    <h1>{product.name}</h1>

                    <p className="product-details-description">
                        {product.description}
                    </p>

                    {selectedVariant && (
                        <div className="product-details-prices">
                            <span className="details-current-price">
                                ₹{selectedVariant.finalPrice ?? selectedVariant.price}
                            </span>

                            {selectedVariant.discountPercentage > 0 ? (
                                <>
                                    <span className="details-original-price">
                                        ₹{selectedVariant.price}
                                    </span>
                                    <span className="details-discount">
                                        {selectedVariant.discountPercentage}% OFF
                                    </span>
                                </>
                            ) : (
                                selectedVariant.originalPrice > selectedVariant.price && (
                                    <span className="details-original-price">
                                        ₹{selectedVariant.originalPrice}
                                    </span>
                                )
                            )}
                        </div>
                    )}

                    <div className="product-details-divider"></div>

                    {hasVariants && (
                        <div className="product-variant-section">
                            <h3>Select Variant</h3>

                            <div className="product-variant-list">
                                {product.variants.map((variant) => (
                                    <button
                                        type="button"
                                        key={variant._id}
                                        disabled={!variant.isActive || variant.stock <= 0}
                                        className={`product-variant-button ${
                                            selectedVariant?._id === variant._id
                                                ? "selected"
                                                : ""
                                        }`}
                                        onClick={() => handleVariantChange(variant)}
                                    >
                                        {variant.size || variant.sku}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {selectedVariant && (
                        <div className="product-stock-info">
                            {selectedVariant.stock > 0 ? (
                                <span className="in-stock">
                                    <span></span>
                                    In Stock ({selectedVariant.stock} available)
                                </span>
                            ) : (
                                <span className="out-of-stock">Out of Stock</span>
                            )}
                        </div>
                    )}

                    {!selectedVariant && (
                        <p className="out-of-stock">Currently unavailable</p>
                    )}

                    <div className="product-quantity-section">
                        <h3>Quantity</h3>

                        <div className="product-quantity-control">
                            <button
                                type="button"
                                onClick={decreaseQuantity}
                                disabled={quantity <= 1}
                            >
                                −
                            </button>

                            <span>{quantity}</span>

                            <button
                                type="button"
                                onClick={increaseQuantity}
                                disabled={
                                    !selectedVariant ||
                                    quantity >= selectedVariant.stock
                                }
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {cartMessage && (
                        <div className={`cart-message ${messageType}`}>
                            {cartMessage}
                        </div>
                    )}

                    <div className="product-details-actions">
                        <button
                            type="button"
                            className="details-add-cart"
                            disabled={!isAvailable || isAddingToCart}
                            onClick={handleAddToCart}
                        >
                            {isAddingToCart ? "Adding..." : "Add to Cart"}
                        </button>

                        <button
                            type="button"
                            className={`details-wishlist ${
                                isInWishlist(product._id) ? "active" : ""
                            }`}
                            onClick={handleWishlist}
                        >
                            {isInWishlist(product._id) ? "♥" : "♡"}
                        </button>

                        <button
                            type="button"
                            className="details-buy-now"
                            disabled={!isAvailable}
                            onClick={handleBuyNow}
                        >
                            Buy Now
                        </button>
                    </div>
                </div>
            </div>

            <div className="product-reviews-heading">
                <h2>Customer Reviews</h2>

                <p className="product-reviews-subtitle">
                    What customers say about this product
                </p>

                <div className="product-reviews-summary">
                    <span className="reviews-average">
                        {averageRating.toFixed(1)}
                    </span>

                    <div className="reviews-summary-details">
                        <div className="reviews-summary-stars">
                            {"★".repeat(Math.round(averageRating))}
                            {"☆".repeat(5 - Math.round(averageRating))}
                        </div>

                        <span>{totalReviews} Customer Reviews</span>
                    </div>
                </div>
            </div>

            {!reviewEligibilityLoading && canReview && (
                <div className="product-review-form">
                    <h3>{myReview ? "Edit Your Review" : "Write a Review"}</h3>

                    <label htmlFor="review-rating">Rating</label>
                    <select
                        id="review-rating"
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                    >
                        <option value={5}>5 - Excellent</option>
                        <option value={4}>4 - Very Good</option>
                        <option value={3}>3 - Good</option>
                        <option value={2}>2 - Fair</option>
                        <option value={1}>1 - Poor</option>
                    </select>

                    <label htmlFor="review-comment">Your Review</label>
                    <textarea
                        id="review-comment"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share your experience with this product..."
                        maxLength={500}
                    />

                    <span className="review-character-count">
                        {reviewComment.length}/500 characters
                    </span>

                    {reviewMessage && (
                        <p className="review-success-message">
                            {reviewMessage}
                        </p>
                    )}

                    {reviewError && (
                        <p className="review-error-message">
                            {reviewError}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={handleReviewSubmit}
                        disabled={reviewSubmitting}
                    >
                        {reviewSubmitting
                            ? "Submitting..."
                            : myReview
                                ? "Update Review"
                                : "Submit Review"}
                    </button>
                </div>
            )}

            <section className="product-reviews-section">
                {reviewLoading ? (
                    <p className="reviews-loading">Loading reviews...</p>
                ) : reviews.length === 0 ? (
                    <div className="no-reviews">
                        <p>No reviews available for this product.</p>
                    </div>
                ) : (
                    <>
                        <div className="product-reviews-grid">
                            {reviews.map((review) => (
                                <div
                                    className="product-review-card"
                                    key={review._id}
                                >
                                    <div className="product-review-rating">
                                        {"★".repeat(review.rating)}
                                        {"☆".repeat(5 - review.rating)}
                                    </div>

                                    <p>{review.comment}</p>
                                </div>
                            ))}
                        </div>

                        {totalReviewPages > 1 && (
                            <div className="product-reviews-pagination">
                                <button
                                    type="button"
                                    disabled={reviewPage === 1 || reviewLoading}
                                    onClick={() =>
                                        handleReviewPageChange(reviewPage - 1)
                                    }
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {reviewPage} of {totalReviewPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={
                                        reviewPage >= totalReviewPages ||
                                        reviewLoading
                                    }
                                    onClick={() =>
                                        handleReviewPageChange(reviewPage + 1)
                                    }
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>

            {relatedProducts.length > 0 && (
                <section className="related-products-section">
                    <h2>Related Products</h2>

                    <div className="related-products-grid">
                        {relatedProducts.map((item) => {
                            const variant = item.variants?.find(
                                variant => variant.isActive && variant.stock > 0
                            );

                            if (!variant) return null;

                            return (
                                <div
                                    className="product-card"
                                    key={item._id}
                                    onClick={() => navigate(`/product/${item._id}`)}
                                >
                                    <img
                                        className="product-card-image"
                                        src={getImageUrl(item.images?.[0])}
                                        alt={item.name}
                                    />

                                    <div className="product-card-details">
                                        <h3>{item.name}</h3>

                                        <p className="product-card-description">
                                            {item.description}
                                        </p>

                                        <div className="product-card-price">
                                            ₹{variant.finalPrice ?? variant.price}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {showLoginModal && (
                <div className="login-required-overlay">
                    <div className="login-required-modal">
                        <h2>Login Required</h2>

                        <p>
                            Please login to continue shopping and use this feature.
                        </p>

                        <button
                            type="button"
                            className="login-required-button"
                            onClick={() => navigate("/login")}
                        >
                            Login
                        </button>

                        <button
                            type="button"
                            className="login-cancel-button"
                            onClick={() => setShowLoginModal(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ProductDetails;
