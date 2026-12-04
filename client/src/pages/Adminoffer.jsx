
import { useState, useEffect } from "react";
import AdminNavbar from "../components/AdminNavbar";
import AdminHeader from "../components/AdminHeader";
import "./Adminoffer.css";

const API = "http://localhost:5000/api";

const getItemName = (item) =>
    item?.name || item?.productName || item?.title || "Unnamed";

const getId = (item) =>
    typeof item === "string" ? item : item?._id;

const formatDate = (date) => {
    if (!date) return "";
    const value = new Date(date);
    value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
    return value.toISOString().slice(0, 16);
};

function SelectionPanel({
    title,
    items,
    selectedItems,
    checkedItems,
    setCheckedItems,
    onAdd,
    onRemove,
    mode
}) {
    const [search, setSearch] = useState("");

    const filteredItems = items.filter((item) =>
        getItemName(item).toLowerCase().includes(search.toLowerCase())
    );

    const toggleItem = (id) => {
        setCheckedItems((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );
    };

    return (
        <div className="offer-selection-panel">
            <h3>{title}</h3>

            <input
                type="text"
                placeholder={`Search ${title.toLowerCase()}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

            <div className="offer-selection-list">
                {mode === "available" ? (
                    filteredItems.length > 0 ? (
                        filteredItems.map((item) => {
                            const id = getId(item);

                            return (
                                <label key={id} className="offer-selection-item">
                                    <input
                                        type="checkbox"
                                        checked={checkedItems.includes(id)}
                                        onChange={() => toggleItem(id)}
                                    />
                                    <span>{getItemName(item)}</span>
                                </label>
                            );
                        })
                    ) : (
                        <p>No items available</p>
                    )
                ) : (
                    filteredItems.length > 0 ? (
                        filteredItems.map((item) => (
                            <div
                                className="offer-selected-item"
                                key={getId(item)}
                            >
                                <span>{getItemName(item)}</span>
                                <button
                                    type="button"
                                    onClick={() => onRemove(getId(item))}
                                >
                                    ×
                                </button>
                            </div>
                        ))
                    ) : (
                        <p>No items selected</p>
                    )
                )}
            </div>

            {mode === "available" && (
                <button
                    type="button"
                    className="offer-selection-add"
                    onClick={onAdd}
                    disabled={checkedItems.length === 0}
                >
                    Add Selected
                </button>
            )}

            {mode === "selected" && selectedItems.length > 0 && (
                <button
                    type="button"
                    className="offer-selection-clear"
                    onClick={() => selectedItems.forEach((item) => onRemove(getId(item)))}
                >
                    Clear All
                </button>
            )}
        </div>
    );
}

function AdminOffer() {
    const [offers, setOffers] = useState([]);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");

    const [search, setSearch] = useState("");
    const [offerType, setOfferType] = useState("All");
    const [status, setStatus] = useState("All");

    const [showForm, setShowForm] = useState(false);
    const [showView, setShowView] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [selectedOffer, setSelectedOffer] = useState(null);
    const [editingOfferId, setEditingOfferId] = useState(null);
    const [deleteOfferId, setDeleteOfferId] = useState(null);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [formOfferType, setFormOfferType] = useState("Product");
    const [discountPercentage, setDiscountPercentage] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [offerStatus, setOfferStatus] = useState("Active");

    const [selectedProducts, setSelectedProducts] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);

    const [checkedProducts, setCheckedProducts] = useState([]);
    const [checkedCategories, setCheckedCategories] = useState([]);

    const fetchOffers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/offers`, {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch offers");
            }

            setOffers(data.offers || []);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await fetch(`${API}/products?page=1&limit=100`, {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch products");
            }

            setProducts(data.products || []);
        } catch (error) {
            setError(error.message);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await fetch(`${API}/category?page=1&limit=100`, {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch categories");
            }

            setCategories(data.categories || []);
        } catch (error) {
            setError(error.message);
        }
    };

    useEffect(() => {
        fetchOffers();
        fetchProducts();
        fetchCategories();
    }, []);

    const resetForm = () => {
        setName("");
        setDescription("");
        setFormOfferType("Product");
        setDiscountPercentage("");
        setStartDate("");
        setEndDate("");
        setOfferStatus("Active");
        setSelectedProducts([]);
        setSelectedCategories([]);
        setCheckedProducts([]);
        setCheckedCategories([]);
        setEditingOfferId(null);
        setFormError("");
    };

    const handleClearFilters = () => {
        setSearch("");
        setOfferType("All");
        setStatus("All");
    };

    const handleOfferTypeChange = (value) => {
        setFormOfferType(value);
        setSelectedProducts([]);
        setSelectedCategories([]);
        setCheckedProducts([]);
        setCheckedCategories([]);
    };

    const handleAddSelectedProducts = () => {
        const selected = products.filter((product) =>
            checkedProducts.includes(getId(product))
        );

        setSelectedProducts((previous) => {
            const existingIds = previous.map(getId);
            return [
                ...previous,
                ...selected.filter((item) => !existingIds.includes(getId(item)))
            ];
        });

        setCheckedProducts([]);
    };

    const handleAddSelectedCategories = () => {
        const selected = categories.filter((category) =>
            checkedCategories.includes(getId(category))
        );

        setSelectedCategories((previous) => {
            const existingIds = previous.map(getId);
            return [
                ...previous,
                ...selected.filter((item) => !existingIds.includes(getId(item)))
            ];
        });

        setCheckedCategories([]);
    };

    const validateForm = () => {
        if (!name.trim() || !discountPercentage || !startDate || !endDate) {
            setFormError("Please fill all required fields");
            return false;
        }

        if (
            Number(discountPercentage) < 1 ||
            Number(discountPercentage) > 100
        ) {
            setFormError("Discount percentage must be between 1 and 100");
            return false;
        }

        if (new Date(endDate) <= new Date(startDate)) {
            setFormError("End date must be after start date");
            return false;
        }

        if (formOfferType === "Product" && selectedProducts.length === 0) {
            setFormError("Please select at least one product");
            return false;
        }

        if (formOfferType === "Category" && selectedCategories.length === 0) {
            setFormError("Please select at least one category");
            return false;
        }

        return true;
    };

    const getFormData = () => ({
        name: name.trim(),
        description: description.trim(),
        offerType: formOfferType,
        products: formOfferType === "Product"
            ? selectedProducts.map(getId)
            : [],
        categories: formOfferType === "Category"
            ? selectedCategories.map(getId)
            : [],
        discountPercentage: Number(discountPercentage),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        ...(editingOfferId ? { status: offerStatus } : {})
    });

    const handleAddOffer = async () => {
        if (!validateForm()) return;

        try {
            setFormError("");

            const response = await fetch(`${API}/offers`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(getFormData())
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to create offer");
            }

            setShowForm(false);
            resetForm();
            await fetchOffers();
        } catch (error) {
            setFormError(error.message);
        }
    };

    const handleEditOffer = (offer) => {
        setEditingOfferId(offer._id);
        setName(offer.name || "");
        setDescription(offer.description || "");
        setFormOfferType(offer.offerType);
        setDiscountPercentage(offer.discountPercentage);

        setStartDate(formatDate(offer.startDate));
        setEndDate(formatDate(offer.endDate));
        setOfferStatus(offer.status || "Active");

        const availableItems = offer.offerType === "Product"
            ? products
            : categories;

        const selectedItems = offer.offerType === "Product"
            ? offer.products || []
            : offer.categories || [];

        const resolvedItems = selectedItems.map((item) => {
            if (typeof item === "object" && item?._id) return item;

            return availableItems.find(
                (available) => getId(available) === getId(item)
            ) || { _id: getId(item), name: "Unnamed" };
        });

        if (offer.offerType === "Product") {
            setSelectedProducts(resolvedItems);
            setSelectedCategories([]);
        } else {
            setSelectedCategories(resolvedItems);
            setSelectedProducts([]);
        }

        setCheckedProducts([]);
        setCheckedCategories([]);
        setFormError("");
        setError("");
        setShowForm(true);
    };

    const handleUpdateOffer = async () => {
        if (!validateForm()) return;

        try {
            setFormError("");

            const response = await fetch(
                `${API}/offers/${editingOfferId}`,
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(getFormData())
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update offer");
            }

            setShowForm(false);
            resetForm();
            await fetchOffers();
        } catch (error) {
            setFormError(error.message);
        }
    };

    const handleDeleteOffer = async () => {
        try {
            setError("");

            const response = await fetch(
                `${API}/offers/${deleteOfferId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete offer");
            }

            setShowDeleteModal(false);
            setDeleteOfferId(null);
            await fetchOffers();
        } catch (error) {
            setError(error.message);
            setShowDeleteModal(false);
        }
    };

    const filteredOffers = offers.filter((offer) => {
        const matchesSearch = (offer.name || "")
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesType =
            offerType === "All" || offer.offerType === offerType;

        const matchesStatus =
            status === "All" || offer.status === status;

        return matchesSearch && matchesType && matchesStatus;
    });

    const totalOffers = offers.length;
    const activeOffers = offers.filter(
        (offer) => offer.status === "Active"
    ).length;
    const inactiveOffers = offers.filter(
        (offer) => offer.status === "Inactive"
    ).length;

    return (
        <div className="offer-page">
            <AdminNavbar />

            <div className="offer-layout">
                <AdminHeader />

                <main className="offer-content">

                    <div className="offer-heading">
                        <div className="offer-heading-text">
                            <p className="offer-breadcrumb">Admin / Offer</p>
                            <h1>Offers</h1>
                            <p className="offer-description">
                                Manage your product and category offers
                            </p>
                        </div>

                        <button
                            type="button"
                            className="add-offer-btn"
                            onClick={() => {
                                resetForm();
                                setError("");
                                setShowForm(true);
                            }}
                        >
                            + Add Offer
                        </button>
                    </div>

                    {error && <p className="offer-error">{error}</p>}

                    <div className="offer-stats">
                        <div className="offer-stat-card">
                            <div>
                                <h3>Total Offers</h3>
                                <p>{totalOffers}</p>
                            </div>
                        </div>

                        <div className="offer-stat-card">
                            <div>
                                <h3>Active Offers</h3>
                                <p>{activeOffers}</p>
                            </div>
                        </div>

                        <div className="offer-stat-card">
                            <div>
                                <h3>Inactive Offers</h3>
                                <p>{inactiveOffers}</p>
                            </div>
                        </div>
                    </div>

                    <div className="offer-filters">
                        <div className="offer-search">
                            <input
                                type="text"
                                placeholder="Search offer name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />

                            <button
                                type="button"
                                onClick={handleClearFilters}
                            >
                                Clear
                            </button>
                        </div>

                        <div className="offer-filter-group">
                            <select
                                value={offerType}
                                onChange={(e) => setOfferType(e.target.value)}
                            >
                                <option value="All">All Offer Types</option>
                                <option value="Product">Product</option>
                                <option value="Category">Category</option>
                            </select>

                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="All">All Status</option>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    {showForm && (
                        <div className="offer-modal-overlay">
                            <div className="offer-modal">
                                <div className="offer-modal-header">
                                    <h2>
                                        {editingOfferId ? "Edit Offer" : "Add New Offer"}
                                    </h2>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            resetForm();
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>

                                {formError && (
                                    <p className="offer-error">{formError}</p>
                                )}

                                <div className="offer-form-group">
                                    <label>Offer Name</label>
                                    <input
                                        type="text"
                                        placeholder="Enter offer name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>

                                <div className="offer-form-group">
                                    <label>Description</label>
                                    <textarea
                                        placeholder="Enter offer description"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        rows="3"
                                    />
                                </div>

                                <div className="offer-form-group">
                                    <label>Offer Type</label>
                                    <select
                                        value={formOfferType}
                                        onChange={(e) => handleOfferTypeChange(e.target.value)}
                                        disabled={Boolean(editingOfferId)}
                                    >
                                        <option value="Product">Product</option>
                                        <option value="Category">Category</option>
                                    </select>
                                </div>

                                {formOfferType === "Product" ? (
                                    <div className="offer-selection-grid">
                                        <SelectionPanel
                                            title="Available Products"
                                            items={products.filter((item) =>
                                                !selectedProducts.some(
                                                    (selected) => getId(selected) === getId(item)
                                                )
                                            )}
                                            selectedItems={selectedProducts}
                                            checkedItems={checkedProducts}
                                            setCheckedItems={setCheckedProducts}
                                            onAdd={handleAddSelectedProducts}
                                            mode="available"
                                        />

                                        <SelectionPanel
                                            title="Selected Products"
                                            items={selectedProducts}
                                            selectedItems={selectedProducts}
                                            onRemove={(id) => setSelectedProducts(
                                                (previous) => previous.filter(
                                                    (item) => getId(item) !== id
                                                )
                                            )}
                                            mode="selected"
                                        />
                                    </div>
                                ) : (
                                    <div className="offer-selection-grid">
                                        <SelectionPanel
                                            title="Available Categories"
                                            items={categories.filter((item) =>
                                                !selectedCategories.some(
                                                    (selected) => getId(selected) === getId(item)
                                                )
                                            )}
                                            selectedItems={selectedCategories}
                                            checkedItems={checkedCategories}
                                            setCheckedItems={setCheckedCategories}
                                            onAdd={handleAddSelectedCategories}
                                            mode="available"
                                        />

                                        <SelectionPanel
                                            title="Selected Categories"
                                            items={selectedCategories}
                                            selectedItems={selectedCategories}
                                            onRemove={(id) => setSelectedCategories(
                                                (previous) => previous.filter(
                                                    (item) => getId(item) !== id
                                                )
                                            )}
                                            mode="selected"
                                        />
                                    </div>
                                )}

                                <div className="offer-form-group">
                                    <label>Discount Percentage (%)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        placeholder="Enter discount percentage"
                                        value={discountPercentage}
                                        onChange={(e) => setDiscountPercentage(e.target.value)}
                                    />
                                </div>

                                <div className="offer-form-group">
                                    <label>Start Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                    />
                                </div>

                                <div className="offer-form-group">
                                    <label>End Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                    />
                                </div>

                                {editingOfferId && (
                                    <div className="offer-form-group">
                                        <label>Status</label>
                                        <select
                                            value={offerStatus}
                                            onChange={(e) => setOfferStatus(e.target.value)}
                                        >
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                        </select>
                                    </div>
                                )}

                                <div className="offer-form-actions">
                                    <button
                                        type="button"
                                        onClick={editingOfferId ? handleUpdateOffer : handleAddOffer}
                                    >
                                        {editingOfferId ? "Update Offer" : "Add Offer"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            resetForm();
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {showView && selectedOffer && (
                        <div className="offer-modal-overlay">
                            <div className="offer-modal">
                                <div className="offer-modal-header">
                                    <h2>Offer Details</h2>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowView(false);
                                            setSelectedOffer(null);
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>

                                <div className="offer-view-details">
                                    <p><strong>Offer Name:</strong> {selectedOffer.name}</p>
                                    <p><strong>Description:</strong> {selectedOffer.description || "-"}</p>
                                    <p><strong>Offer Type:</strong> {selectedOffer.offerType}</p>
                                    <p><strong>Discount:</strong> {selectedOffer.discountPercentage}%</p>
                                    <p><strong>Start Date:</strong> {new Date(selectedOffer.startDate).toLocaleString()}</p>
                                    <p><strong>End Date:</strong> {new Date(selectedOffer.endDate).toLocaleString()}</p>
                                    <p><strong>Status:</strong> {selectedOffer.status}</p>

                                    <div>
                                        <strong>
                                            {selectedOffer.offerType === "Product"
                                                ? "Selected Products:"
                                                : "Selected Categories:"}
                                        </strong>

                                        <ul>
                                            {(selectedOffer.offerType === "Product"
                                                ? selectedOffer.products
                                                : selectedOffer.categories
                                            )?.map((item) => (
                                                <li key={getId(item)}>
                                                    {getItemName(item)}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="offer-form-actions">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowView(false);
                                            setSelectedOffer(null);
                                        }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {showDeleteModal && (
                        <div className="offer-modal-overlay">
                            <div className="offer-delete-modal">
                                <div className="offer-delete-icon">!</div>

                                <h2>Delete Offer?</h2>

                                <p>
                                    Are you sure you want to delete this offer?
                                    This action cannot be undone.
                                </p>

                                <div className="offer-form-actions">
                                    <button
                                        type="button"
                                        onClick={handleDeleteOffer}
                                    >
                                        Yes, Delete
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDeleteModal(false);
                                            setDeleteOfferId(null);
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <section className="offer-list">
                        {loading ? (
                            <p>Loading offers...</p>
                        ) : filteredOffers.length > 0 ? (
                            <div className="offer-table-wrapper">
                                <table className="offer-table">
                                    <thead>
                                        <tr>
                                            <th>Offer Name</th>
                                            <th>Offer Type</th>
                                            <th>Discount (%)</th>
                                            <th>Start Date</th>
                                            <th>End Date</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredOffers.map((offer) => (
                                            <tr key={offer._id}>
                                                <td>{offer.name}</td>
                                                <td>{offer.offerType}</td>
                                                <td>{offer.discountPercentage}%</td>
                                                <td>{new Date(offer.startDate).toLocaleDateString()}</td>
                                                <td>{new Date(offer.endDate).toLocaleDateString()}</td>
                                                <td>{offer.status}</td>
                                                <td>
                                                    <div className="offer-card-actions">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedOffer(offer);
                                                                setShowView(true);
                                                            }}
                                                        >
                                                            View
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleEditOffer(offer)}
                                                        >
                                                            Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setDeleteOfferId(offer._id);
                                                                setShowDeleteModal(true);
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p>No offers found</p>
                        )}
                    </section>

                </main>
            </div>
        </div>
    );
}

export default AdminOffer;
