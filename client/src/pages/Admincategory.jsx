
import { useState, useEffect } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import AdminNavbar from '../components/AdminNavbar.jsx';
import './Admincategory.css';

function AdminCategory() {
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);

    const [showEditForm, setShowEditForm] = useState(false);
    const [editCategoryId, setEditCategoryId] = useState('');
    const [editCategoryName, setEditCategoryName] = useState('');
    const [editCategoryDescription, setEditCategoryDescription] = useState('');
    const [editCategoryStatus, setEditCategoryStatus] = useState('Active');

    const [categoryName, setCategoryName] = useState('');
    const [categoryDescription, setCategoryDescription] = useState('');
    const [categoryStatus, setCategoryStatus] = useState('Active');

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteCategoryId, setDeleteCategoryId] = useState('');

    const filteredCategories = categories.filter((category) => {
        const matchSearch =
            category.name.toLowerCase().includes(search.toLowerCase()) ||
            (category.slug || '').toLowerCase().includes(search.toLowerCase());

        const matchStatus =
            activeFilter === 'All' ||
            category.status === activeFilter;

        return matchSearch && matchStatus;
    });

    const activeCount = categories.filter(
        (category) => category.status === 'Active'
    ).length;

    const inactiveCount = categories.filter(
        (category) => category.status === 'Inactive'
    ).length;

    const fetchCategories = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await fetch(
                'http://localhost:5000/api/category',
                {
                    credentials: 'include'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch categories');
            }

            setCategories(data.categories || []);

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (id, currentStatus) => {
        const newStatus =
            currentStatus === 'Active' ? 'Inactive' : 'Active';

        try {
            setError('');

            const response = await fetch(
                `http://localhost:5000/api/category/${id}`,
                {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Failed to update category status');
            }

            await fetchCategories();

        } catch (error) {
            setError(error.message);
        }
    };

    const handleAddCategory = async () => {
        if (!categoryName.trim()) {
            setError('Category name is required');
            return;
        }

        try {
            setError('');

            const response = await fetch(
                'http://localhost:5000/api/category',
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        name: categoryName.trim(),
                        description: categoryDescription.trim(),
                        status: categoryStatus
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Failed to add category');
            }

            setCategoryName('');
            setCategoryDescription('');
            setCategoryStatus('Active');
            setShowAddForm(false);

            await fetchCategories();

        } catch (error) {
            setError(error.message);
        }
    };

    const handleEditClick = (category) => {
        setEditCategoryId(category._id);
        setEditCategoryName(category.name);
        setEditCategoryDescription(category.description || '');
        setEditCategoryStatus(category.status);
        setShowEditForm(true);
        setShowAddForm(false);
        setError('');
    };

    const handleUpdateCategory = async () => {
        if (!editCategoryName.trim()) {
            setError('Category name is required');
            return;
        }

        try {
            setError('');

            const response = await fetch(
                `http://localhost:5000/api/category/${editCategoryId}`,
                {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        name: editCategoryName.trim(),
                        description: editCategoryDescription.trim(),
                        status: editCategoryStatus
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Failed to update category');
            }

            setShowEditForm(false);
            await fetchCategories();

        } catch (error) {
            setError(error.message);
        }
    };

    const handleDeleteCategory = async () => {
        try {
            setError('');

            const response = await fetch(
                `http://localhost:5000/api/category/${deleteCategoryId}`,
                {
                    method: 'DELETE',
                    credentials: 'include'
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Failed to delete category');
            }

            setShowDeleteModal(false);
            setDeleteCategoryId('');

            await fetchCategories();

        } catch (error) {
            setError(error.message);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleClear = () => {
        setSearch('');
        setActiveFilter('All');
    };

    return (
        <div className="category-page">
            <AdminNavbar />

            <div className="category-layout">
                <AdminHeader />

                <section className="category-header">
                    <div>
                        <p>Admin / Categories</p>
                        <h1>Categories</h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setError('');
                            setCategoryName('');
                            setCategoryDescription('');
                            setCategoryStatus('Active');
                            setShowAddForm(true);
                            setShowEditForm(false);
                        }}
                    >
                        + Add Category
                    </button>
                </section>

                {showAddForm && (
                    <div className="category-modal-overlay">
                        <div className="category-modal">
                            <div className="category-modal-header">
                                <h2>Add New Category</h2>

                                <button
                                    type="button"
                                    onClick={() => setShowAddForm(false)}
                                >
                                    ×
                                </button>
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="categoryName">Category Name</label>
                                <input
                                    type="text"
                                    id="categoryName"
                                    placeholder="Enter category name"
                                    value={categoryName}
                                    onChange={(e) => setCategoryName(e.target.value)}
                                />
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="categoryDescription">Description</label>
                                <textarea
                                    id="categoryDescription"
                                    placeholder="Enter category description"
                                    value={categoryDescription}
                                    onChange={(e) => setCategoryDescription(e.target.value)}
                                    rows="3"
                                />
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="categoryStatus">Status</label>
                                <select
                                    id="categoryStatus"
                                    value={categoryStatus}
                                    onChange={(e) => setCategoryStatus(e.target.value)}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>

                            {error && <p className="category-error">{error}</p>}

                            <div className="category-form-actions">
                                <button type="button" onClick={handleAddCategory}>
                                    Add Category
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowAddForm(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showEditForm && (
                    <div className="category-modal-overlay">
                        <div className="category-modal">
                            <div className="category-modal-header">
                                <h2>Edit Category</h2>

                                <button
                                    type="button"
                                    onClick={() => setShowEditForm(false)}
                                >
                                    ×
                                </button>
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="editCategoryName">Category Name</label>
                                <input
                                    type="text"
                                    id="editCategoryName"
                                    value={editCategoryName}
                                    onChange={(e) => setEditCategoryName(e.target.value)}
                                />
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="editCategoryDescription">Description</label>
                                <textarea
                                    id="editCategoryDescription"
                                    value={editCategoryDescription}
                                    onChange={(e) => setEditCategoryDescription(e.target.value)}
                                    rows="3"
                                />
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="editCategoryStatus">Status</label>
                                <select
                                    id="editCategoryStatus"
                                    value={editCategoryStatus}
                                    onChange={(e) => setEditCategoryStatus(e.target.value)}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>

                            {error && <p className="category-error">{error}</p>}

                            <div className="category-form-actions">
                                <button
                                    type="button"
                                    onClick={handleUpdateCategory}
                                >
                                    Update Category
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowEditForm(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showDeleteModal && (
                    <div className="category-modal-overlay">
                        <div className="category-delete-modal">
                            <div className="category-delete-icon">!</div>
                            <h2>Delete Category?</h2>
                            <p>
                                Are you sure you want to delete this category
                                and its products? This action cannot be undone.
                            </p>

                            <div className="category-form-actions">
                                <button
                                    type="button"
                                    onClick={handleDeleteCategory}
                                >
                                    Yes, Delete
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setDeleteCategoryId('');
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <section className="category-toolbar">
                    <div className="category-search">
                        <input
                            type="text"
                            placeholder="Search categories by name or slug..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        <button
                            type="button"
                            onClick={handleClear}
                        >
                            Clear
                        </button>
                    </div>

                    <div className="category-filter">
                        <button
                            type="button"
                            className={activeFilter === 'All' ? 'active' : ''}
                            onClick={() => setActiveFilter('All')}
                        >
                            All ({categories.length})
                        </button>

                        <button
                            type="button"
                            className={activeFilter === 'Active' ? 'active' : ''}
                            onClick={() => setActiveFilter('Active')}
                        >
                            Active ({activeCount})
                        </button>

                        <button
                            type="button"
                            className={activeFilter === 'Inactive' ? 'active' : ''}
                            onClick={() => setActiveFilter('Inactive')}
                        >
                            Inactive ({inactiveCount})
                        </button>
                    </div>
                </section>

                <section className="category-list">
                    {error && !showAddForm && !showEditForm && (
                        <p className="category-error">{error}</p>
                    )}

                    {loading ? (
                        <p>Loading categories...</p>
                    ) : filteredCategories.length > 0 ? (
                        <div className="category-table-wrapper">
                            <table className="category-table">
                                <thead>
                                    <tr>
                                        <th>Category Name</th>
                                        <th>Description</th>
                                        <th>Slug</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredCategories.map((category) => (
                                        <tr key={category._id}>
                                            <td>{category.name}</td>
                                            <td>
                                                {category.description || '-'}
                                            </td>
                                            <td>{category.slug}</td>
                                            <td>
                                                <span
                                                    className={
                                                        category.status === 'Active'
                                                            ? 'category-status active-status'
                                                            : 'category-status inactive-status'
                                                    }
                                                >
                                                    {category.status}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="category-table-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditClick(category)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setDeleteCategoryId(category._id);
                                                            setShowDeleteModal(true);
                                                        }}
                                                    >
                                                        Delete
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleStatusChange(
                                                                category._id,
                                                                category.status
                                                            )
                                                        }
                                                    >
                                                        {category.status === 'Active'
                                                            ? 'Deactivate'
                                                            : 'Activate'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="no-category">
                            Category not found
                        </p>
                    )}
                </section>
            </div>
        </div>
    );
}

export default AdminCategory;
