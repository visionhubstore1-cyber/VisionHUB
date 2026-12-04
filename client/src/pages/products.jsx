
import { useState, useEffect, useContext } from "react";
import Navbar from "../components/navbar";
import "./products.css";
import authContext from "../Context/authContext";
import cartContext from "../Context/cartContext";
import { useNavigate, useSearchParams } from "react-router";
import Notification from "../components/Notification";
function Products() {
    const { user } = useContext(authContext);

    const {
        addToWishlist,
        removeFromWishlist,
        isInWishlist
    } = useContext(cartContext);

    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "latest";
    const appliedCategory = searchParams.get("categoryId") || "";
    const appliedMinPrice = searchParams.get("minPrice") || "";
    const appliedMaxPrice = searchParams.get("maxPrice") || "";

    const page = Math.max(
        Number.parseInt(searchParams.get("page"), 10) || 1,
        1
    );

    const [searchInput, setSearchInput] = useState(search);

    const [sortProducts, setSortProducts] = useState([]);
    const [products, setProducts] = useState([]);
    const [totalProducts, setTotalProducts] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [categories, setCategories] = useState([]);

    const [selectedCategory, setSelectedCategory] = useState(appliedCategory);
    const [minPrice, setMinPrice] = useState(appliedMinPrice);
    const [maxPrice, setMaxPrice] = useState(appliedMaxPrice);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notification, setNotification] = useState(null);

    const limit = 6;

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    useEffect(() => {
        setSelectedCategory(appliedCategory);
        setMinPrice(appliedMinPrice);
        setMaxPrice(appliedMaxPrice);
    }, [appliedCategory, appliedMinPrice, appliedMaxPrice]);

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

            setSearchParams(params, {
                replace: true
            });

        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };

    }, [searchInput, search, searchParams, setSearchParams]);

    useEffect(() => {
        let cancelled = false;

        const fetchProducts = async () => {
            try {
                setLoading(true);
                setError("");

                const params = new URLSearchParams();

                params.set("sort", sort);
                params.set("page", String(page));
                params.set("limit", String(limit));

                if (search.trim()) {
                    params.set("search", search.trim());
                }

                if (appliedCategory) {
                    params.set("categoryId", appliedCategory);
                }

                if (appliedMinPrice !== "") {
                    params.set("minPrice", appliedMinPrice);
                }

                if (appliedMaxPrice !== "") {
                    params.set("maxPrice", appliedMaxPrice);
                }

                const response = await fetch(
                    `http://localhost:5000/api/products?${params.toString()}`,
                    {
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch products"
                    );
                }

                if (cancelled) return;

                setProducts(data.products || []);
                setTotalProducts(
                    data.pagination?.totalProducts || 0
                );
                setTotalPages(
                    data.pagination?.totalPages || 1
                );

            } catch (error) {
                if (cancelled) return;

                setError(error.message);
                setProducts([]);
                setTotalProducts(0);
                setTotalPages(1);

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchProducts();

        return () => {
            cancelled = true;
        };

    }, [
        search,
        sort,
        appliedCategory,
        appliedMinPrice,
        appliedMaxPrice,
        page
    ]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch(
                    "http://localhost:5000/api/category"
                );

                const data = await response.json();

                if (response.ok) {
                    setCategories(data.categories || data);
                }
            } catch (error) {
                console.error(error);
            }
        };

        fetchCategories();
    }, []);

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

    const applyFilters = () => {
        const params = new URLSearchParams(searchParams);

        if (selectedCategory) {
            params.set("categoryId", selectedCategory);
        } else {
            params.delete("categoryId");
        }

        if (minPrice !== "") {
            params.set("minPrice", minPrice);
        } else {
            params.delete("minPrice");
        }

        if (maxPrice !== "") {
            params.set("maxPrice", maxPrice);
        } else {
            params.delete("maxPrice");
        }

        params.delete("page");

        setSearchParams(params);
    };

    const clearFilters = () => {
        setSelectedCategory("");
        setMinPrice("");
        setMaxPrice("");

        const params = new URLSearchParams(searchParams);

        params.delete("categoryId");
        params.delete("minPrice");
        params.delete("maxPrice");
        params.delete("page");

        setSearchParams(params);

    };

    const handlePageChange = (nextPage) => {
        const params = new URLSearchParams(searchParams);

        if (nextPage <= 1) {
            params.delete("page");
        } else {
            params.set("page", String(nextPage));
        }

        setSearchParams(params);
    };

        const handleWishlist = async (e, productId) => {
            e.stopPropagation();

            try {
                if (isInWishlist(productId)) {
                    const data = await removeFromWishlist(productId);

                    setNotification({
                        type: "info",
                        message: data.message || "Product removed from wishlist."
                    });

                } else {
                    const data = await addToWishlist(productId);

                    if (
                        data.message === "Product added to wishlist successfully"
                    ) {
                        setNotification({
                            type: "success",
                            message: "Product added to wishlist successfully."
                        });
                    } else {
                        setNotification({
                            type: "error",
                            message: data.message || "Unable to add product to wishlist."
                        });
                    }
                }
            } catch (error) {
                console.error(error);

                setNotification({
                    type: "error",
                    message: "Something went wrong. Please try again."
                });
            }
        };

    return (
        <div className="product-page">
            <Notification
                notification={notification}
                setNotification={setNotification}
            />

            <Navbar user={user} />

            <div className="product-container">

                <div className="product-toolbar">

                    <div className="product-search">
                        <input
                            type="text"
                            placeholder="Search products..."
                            value={searchInput}
                            onChange={(e) => {
                                setSearchInput(e.target.value);
                            }}
                        />

                        {searchInput && (
                            <button
                                type="button"
                                onClick={() => setSearchInput("")}
                                className="search-clear-btn"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    <div className="product-results-count">
                        Showing {products.length} of {totalProducts} results
                    </div>

                    <div className="product-toolbar-actions">

                        <div className="product-sort">
                            <label htmlFor="product-sort">
                                Sort by:
                            </label>

                            <select
                                id="product-sort"
                                value={sort}
                                onChange={(e) =>
                                    handleSortChange(e.target.value)
                                }
                            >
                                <option value="latest">Default</option>
                                <option value="priceLow">
                                    Price: Low to High
                                </option>
                                <option value="priceHigh">
                                    Price: High to Low
                                </option>
                                <option value="AtoZ">
                                    Name: A–Z
                                </option>
                                <option value="ZtoA">
                                    Name: Z–A
                                </option>
                                <option value="oldest">
                                    Oldest First
                                </option>
                            </select>
                        </div>

                    </div>
                </div>

                <div className="product-filter-panel">

                    <div>
                        <label>Category</label>

                        <select
                            value={selectedCategory}
                            onChange={(e) =>
                                setSelectedCategory(e.target.value)
                            }
                        >
                            <option value="">All Categories</option>

                            {categories.map((category) => (
                                <option
                                    key={category._id}
                                    value={category._id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Minimum Price</label>

                        <input
                            type="number"
                            min="0"
                            placeholder="Min price"
                            value={minPrice}
                            onChange={(e) =>
                                setMinPrice(e.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label>Maximum Price</label>

                        <input
                            type="number"
                            min="0"
                            placeholder="Max price"
                            value={maxPrice}
                            onChange={(e) =>
                                setMaxPrice(e.target.value)
                            }
                        />
                    </div>

                    <button
                        type="button"
                        onClick={applyFilters}
                    >
                        Apply Filters
                    </button>

                    <button
                        type="button"
                        onClick={clearFilters}
                    >
                        Clear
                    </button>

                </div>

                {loading ? (
                    <p>Loading products...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : products.length === 0 ? (
                    <p>No products found.</p>
                ) : (

                    <div className="product-grid">

                        {products.map((product) => {
                            const activeVariants = product.variants.filter(
                                variant => variant.isActive
                            );

                            if (activeVariants.length === 0) return null;

                            const availableVariants = activeVariants.filter(
                                variant => variant.stock > 0
                            );

                            const lowestVariant = activeVariants.reduce(
                                (lowest, current) =>
                                    (current.finalPrice ?? current.price) <
                                    (lowest.finalPrice ?? lowest.price)
                                        ? current
                                        : lowest
                            );

                            const finalPrice =
                                lowestVariant.finalPrice ??
                                lowestVariant.price;

                            const stockStatus =
                                availableVariants.length === 0
                                    ? "Out of Stock"
                                    : availableVariants.some(
                                        variant => variant.stock <= 2
                                    )
                                        ? "Low Stock"
                                        : "In Stock";

                            const hasOffer =
                                lowestVariant.discountPercentage > 0;

                            return (
                                <div
                                    className="product-card"
                                    key={product._id}
                                    onClick={() =>
                                        navigate(`/product/${product._id}`)
                                    }
                                    role="button"
                                    tabIndex={0}
                                >

                                    <img
                                        src={product.images[0]}
                                        alt={product.name}
                                        className="product-card-image"
                                    />

                                    <div className="product-card-details">

                                        <span
                                            className={`stock-status ${
                                                stockStatus === "Out of Stock"
                                                    ? "out-of-stock"
                                                    : stockStatus === "Low Stock"
                                                        ? "low-stock"
                                                        : "in-stock"
                                            }`}
                                        >
                                            {stockStatus}
                                        </span>

                                        <h3>{product.name}</h3>

                                        <p className="product-card-description">
                                            {product.description}
                                        </p>

                                        <div className="product-card-price">
                                            <span>₹{finalPrice}</span>

                                            {hasOffer ? (
                                                <>
                                                    <del>
                                                        ₹{lowestVariant.price}
                                                    </del>

                                                    <span className="offer-discount">
                                                        {lowestVariant.discountPercentage}% OFF
                                                    </span>
                                                </>
                                            ) : (
                                                lowestVariant.originalPrice >
                                                    lowestVariant.price && (
                                                    <del>
                                                        ₹{lowestVariant.originalPrice}
                                                    </del>
                                                )
                                            )}
                                        </div>

                                        <div className="product-card-actions">
                                            <button
                                                type="button"
                                                className={`wishlist-btn ${
                                                    isInWishlist(product._id)
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={(e) =>
                                                    handleWishlist(e, product._id)
                                                }
                                            >
                                                {isInWishlist(product._id)
                                                    ? "♥"
                                                    : "♡"}
                                            </button>
                                        </div>

                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

                {totalPages > 1 && (
                    <div className="product-pagination">

                        <button
                            type="button"
                            disabled={page === 1 || loading}
                            onClick={() =>
                                handlePageChange(page - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>
                            Page {page} of {totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={page >= totalPages || loading}
                            onClick={() =>
                                handlePageChange(page + 1)
                            }
                        >
                            Next
                        </button>

                    </div>
                )}

            </div>
        </div>
    );
}

export default Products;
