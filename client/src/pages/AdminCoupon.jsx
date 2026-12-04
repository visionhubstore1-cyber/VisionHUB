
import { useState, useEffect } from 'react';
import AdminHeader from '../components/AdminHeader.jsx';
import AdminNavbar from '../components/AdminNavbar.jsx';
import './AdminCoupon.css';

function AdminCoupon() {

    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');

    const [showAddForm, setShowAddForm] = useState(false);

    const [couponCode, setCouponCode] = useState('');
    const [campaign, setCampaign] = useState('');
    const [discountType, setDiscountType] = useState('Percentage');
    const [discountValue, setDiscountValue] = useState('');
    const [minPurchase, setMinPurchase] = useState('');
    const [maxDiscount, setMaxDiscount] = useState('');
    const [startDate, setStartDate] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [usageLimit, setUsageLimit] = useState('');
    const [couponStatus, setCouponStatus] = useState('true');

    const [editingCouponId, setEditingCouponId] = useState(null);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteCouponId, setDeleteCouponId] = useState(null);

    const resetForm = () => {
        setCouponCode('');
        setCampaign('');
        setDiscountType('Percentage');
        setDiscountValue('');
        setMinPurchase('');
        setMaxDiscount('');
        setStartDate('');
        setExpiryDate('');
        setUsageLimit('');
        setCouponStatus('true');
        setEditingCouponId(null);
        setFormError('');
    };

    const fetchCoupons = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await fetch(
                'http://localhost:5000/api/coupon',
                {
                    credentials: 'include'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch coupons');
            }

            setCoupons(data.coupons || []);

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const validateForm = () => {
        if (
            !couponCode.trim() ||
            !discountValue ||
            !startDate ||
            !expiryDate
        ) {
            setFormError('Please fill all required fields');
            return false;
        }

        if (
            Number(discountValue) <= 0 ||
            Number(minPurchase) < 0 ||
            (maxDiscount !== '' && Number(maxDiscount) <= 0) ||
            (usageLimit !== '' && Number(usageLimit) <= 0)
        ) {
            setFormError('Please enter valid amounts');
            return false;
        }

        if (
            discountType === 'Percentage' &&
            Number(discountValue) > 100
        ) {
            setFormError('Percentage discount cannot exceed 100');
            return false;
        }

        if (new Date(expiryDate) <= new Date(startDate)) {
            setFormError('Expiry date must be after start date');
            return false;
        }

        return true;
    };

    const handleAddCoupon = async () => {
        if (!validateForm()) {
            return;
        }

        try {
            setFormError('');
            setError('');

            const response = await fetch(
                'http://localhost:5000/api/coupon',
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        code: couponCode.trim().toUpperCase(),
                        campaign: campaign.trim(),
                        discountType,
                        discountValue: Number(discountValue),
                        minPurchase: Number(minPurchase) || 0,
                        maxDiscount:
                            discountType === 'Percentage' && maxDiscount !== ''
                                ? Number(maxDiscount)
                                : null,
                        startDate: new Date(startDate).toISOString(),
                        expiryDate: new Date(expiryDate).toISOString(),
                        usageLimit: usageLimit === '' ? null : Number(usageLimit),
                        isActive: couponStatus === 'true'
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to create coupon');
            }

            setShowAddForm(false);
            resetForm();
            await fetchCoupons();

        } catch (error) {
            setFormError(error.message);
        }
    };

        const handleDeleteCoupon = async () => {
            try {
                setError('');

                const response = await fetch(
                    `http://localhost:5000/api/coupon/${deleteCouponId}`,
                    {
                        method: 'DELETE',
                        credentials: 'include'
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to delete coupon');
                }

                setShowDeleteModal(false);
                setDeleteCouponId(null);

                await fetchCoupons();

            } catch (error) {
                setError(error.message);
                setShowDeleteModal(false);
            }
        };

    const handleEditCoupon = (coupon) => {
        setEditingCouponId(coupon._id);
        setCouponCode(coupon.code);
        setCampaign(coupon.campaign || '');
        setDiscountType(coupon.discountType);
        setDiscountValue(coupon.discountValue);
        setMinPurchase(coupon.minPurchase || '');
        setMaxDiscount(coupon.maxDiscount || '');

        const formatDate = (date) => {
            const value = new Date(date);
            value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
            return value.toISOString().slice(0, 16);
        };

        setStartDate(formatDate(coupon.startDate));
        setExpiryDate(formatDate(coupon.expiryDate));
        setUsageLimit(coupon.usageLimit ?? '');
        setCouponStatus(String(coupon.isActive));

        setFormError('');
        setError('');
        setShowAddForm(true);
    };

    const handleUpdateCoupon = async () => {
        if (!validateForm()) {
            return;
        }

        try {
            setFormError('');
            setError('');

            const response = await fetch(
                `http://localhost:5000/api/coupon/${editingCouponId}`,
                {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        code: couponCode.trim().toUpperCase(),
                        campaign: campaign.trim(),
                        discountType,
                        discountValue: Number(discountValue),
                        minPurchase: Number(minPurchase) || 0,
                        maxDiscount:
                            discountType === 'Percentage' && maxDiscount !== ''
                                ? Number(maxDiscount)
                                : null,
                        startDate: new Date(startDate).toISOString(),
                        expiryDate: new Date(expiryDate).toISOString(),
                        usageLimit: usageLimit === '' ? null : Number(usageLimit),
                        isActive: couponStatus === 'true'
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update coupon');
            }

            setShowAddForm(false);
            resetForm();
            await fetchCoupons();

        } catch (error) {
            setFormError(error.message);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    return (
        <div className="coupon-page">
            <AdminNavbar />

            <div className="coupon-layout">
                <AdminHeader />

                <section className="coupon-header">
                    <div>
                        <p>Admin / coupon</p>
                        <h1>Coupons</h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            resetForm();
                            setError('');
                            setShowAddForm(true);
                        }}
                    >
                        + Add Coupon
                    </button>
                </section>

                {error && (
                    <p className="coupon-error">
                        {error}
                    </p>
                )}

                {showAddForm && (
                    <div className="coupon-modal-overlay">
                        <div className="coupon-modal">

                            <div className="coupon-modal-header">
                                <h2>
                                    {editingCouponId ? 'Edit Coupon' : 'Add New Coupon'}
                                </h2>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddForm(false);
                                        resetForm();
                                    }}
                                >
                                    ×
                                </button>
                            </div>


                                <div className="coupon-form-group">
                                    <label htmlFor="campaign">Campaign Name</label>
                                    <input
                                        type="text"
                                        id="campaign"
                                        placeholder="Enter campaign name"
                                        value={campaign}
                                        onChange={(e) => setCampaign(e.target.value)}
                                    />
                                </div>                            

                            <div className="coupon-form-group">
                                <label htmlFor="couponCode">Coupon Code</label>
                                <input
                                    type="text"
                                    id="couponCode"
                                    placeholder="Enter coupon code"
                                    value={couponCode}
                                    onChange={(e) => setCouponCode(e.target.value)}
                                />
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="discountType">Discount Type</label>
                                <select
                                    id="discountType"
                                    value={discountType}
                                    onChange={(e) => setDiscountType(e.target.value)}
                                >
                                    <option value="Percentage">Percentage</option>
                                    <option value="Fixed">Fixed Amount</option>
                                </select>
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="discountValue">Discount Value</label>
                                <input
                                    type="number"
                                    id="discountValue"
                                    placeholder="Enter discount value"
                                    value={discountValue}
                                    onChange={(e) => setDiscountValue(e.target.value)}
                                />
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="minPurchase">Minimum Purchase</label>
                                <input
                                    type="number"
                                    id="minPurchase"
                                    placeholder="Enter minimum purchase amount"
                                    value={minPurchase}
                                    onChange={(e) => setMinPurchase(e.target.value)}
                                />
                            </div>

                            {discountType === 'Percentage' && (
                                <div className="coupon-form-group">
                                    <label htmlFor="maxDiscount">Maximum Discount</label>
                                    <input
                                        type="number"
                                        id="maxDiscount"
                                        placeholder="Enter maximum discount amount"
                                        value={maxDiscount}
                                        onChange={(e) => setMaxDiscount(e.target.value)}
                                    />
                                </div>
                            )}

                            <div className="coupon-form-group">
                                <label htmlFor="startDate">Start Date</label>
                                <input
                                    type="datetime-local"
                                    id="startDate"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="expiryDate">Expiry Date</label>
                                <input
                                    type="datetime-local"
                                    id="expiryDate"
                                    value={expiryDate}
                                    onChange={(e) => setExpiryDate(e.target.value)}
                                />
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="usageLimit">Usage Limit</label>
                                <input
                                    type="number"
                                    id="usageLimit"
                                    placeholder="Leave empty for unlimited"
                                    value={usageLimit}
                                    onChange={(e) => setUsageLimit(e.target.value)}
                                />
                            </div>

                            <div className="coupon-form-group">
                                <label htmlFor="couponStatus">Status</label>
                                <select
                                    id="couponStatus"
                                    value={couponStatus}
                                    onChange={(e) => setCouponStatus(e.target.value)}
                                >
                                    <option value="true">Active</option>
                                    <option value="false">Inactive</option>
                                </select>
                            </div>
                               {formError && (
                                <p className="coupon-error">
                                    {formError}
                                </p>
                            )}

                            <div className="coupon-form-actions">
                                <button
                                    type="button"
                                    onClick={editingCouponId ? handleUpdateCoupon : handleAddCoupon}
                                >
                                    {editingCouponId ? 'Update Coupon' : 'Add Coupon'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddForm(false);
                                        resetForm();
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                    {showDeleteModal && (
                        <div className="coupon-modal-overlay">
                            <div className="coupon-delete-modal">
                                <div className="coupon-delete-icon">
                                    !
                                </div>

                                <h2>Delete Coupon?</h2>

                                <p>
                                    Are you sure you want to delete this coupon?
                                    This action cannot be undone.
                                </p>

                                <div className="coupon-form-actions">
                                    <button
                                        type="button"
                                        onClick={handleDeleteCoupon}
                                    >
                                        Yes, Delete
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDeleteModal(false);
                                            setDeleteCouponId(null);
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}                

                <section className="coupon-list">
                    {loading ? (
                        <p>Loading coupons...</p>
                    ) : coupons.length > 0 ? (
                        <div className="coupon-table-wrapper">
                            <table className="coupon-table">
                                <thead>
                                    <tr>
                                        <th>Coupon Code</th>
                                        <th>Campaign</th>
                                        <th>Discount Rule</th>
                                        <th>Validity Window</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {coupons.map((coupon) => (
                                        <tr key={coupon._id}>
                                            <td>{coupon.code}</td>
                                            <td>{coupon.campaign || '-'}</td>
                                            <td>
                                                {coupon.discountType === 'Percentage'
                                                    ? `${coupon.discountValue}% OFF`
                                                    : `Flat ₹${coupon.discountValue} OFF`}
                                            </td>
                                            <td>
                                                {new Date(coupon.startDate).toLocaleDateString()}
                                                <br />
                                                to {new Date(coupon.expiryDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                {coupon.isActive ? 'Active' : 'Inactive'}
                                            </td>
                                            <td>
                                                <div className="coupon-card-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditCoupon(coupon)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setDeleteCouponId(coupon._id);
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
                        <p>No coupons found</p>
                    )}
                </section>

            </div>
        </div>
    );
}

export default AdminCoupon;
