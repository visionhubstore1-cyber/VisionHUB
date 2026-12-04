
import { useLocation, useNavigate} from 'react-router';
import { useState } from 'react';
import AdminNavbar from '../components/AdminNavbar';
import AdminHeader from '../components/AdminHeader';
import './AdminCustomerDetails.css';

function AdminCustomerDetails() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const customer = state?.customer;
  const [isBlocked, setIsBlocked] = useState(
  customer?.isBlocked ?? false
  );

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionError, setActionError] = useState('');

  if (!customer) {
    return (
      <div className="admin-layout">
        <AdminNavbar />
        <div className="admin-main">
          <AdminHeader />
          <main className="admin-customer-details-content">
            <p>Customer details not found.</p>
            <button onClick={() => navigate('/admin/customers')}>
              Back to Customers
            </button>
          </main>
        </div>
      </div>
    );
  }

  const initials = customer.name
    ?.split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  
  const addresses = customer.addresses || [];
  
  
  const handleToggleCustomerStatus = async () => {
    console.log('deactivate button clicked')
  setIsUpdating(true);
  setActionError('');

  try {
    const response = await fetch(
      `http://localhost:5000/api/admin/users/${customer._id}/block`,
      {
        method: 'PATCH',
        credentials: 'include',
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Unable to update customer status.');
    }

    setIsBlocked(result.isBlocked);

    setShowDeactivateModal(false);
  } catch (error) {
    setActionError(error.message || 'Something went wrong.');
  } finally {
    setIsUpdating(false);
  }
};

  return (
    <div className="admin-layout">
      <AdminNavbar />

      <div className="admin-main">
        <AdminHeader />

        <main className="admin-customer-details-content">

          <div className="customer-breadcrumb">
            <span onClick={() => navigate('/admin/customers')}>
              Customers
            </span>
            <span>/</span>
            <span>{customer._id}</span>
            <span>({customer.name})</span>
          </div>

          <section className="customer-profile-banner">
            <div className="customer-profile-left">
              <div className="customer-avatar">
                {initials || 'CU'}
              </div>

              <div className="customer-profile-info">
                <div className="customer-profile-title">
                  <h1>{customer.name}</h1>
                  <span className="customer-id">
                    #{customer._id}
                  </span>
                  <span
                    className={
                      isBlocked
                        ? 'customer-status blocked'
                        : 'customer-status active'
                    }
                  >
                    {isBlocked ? 'Blocked' : 'Active'}
                  </span>
                </div>

                <p>
                  {customer.totalOrders ?? 0} Orders
                  {' · '}
                  ₹{(customer.totalSpent ?? 0).toLocaleString('en-IN')}
                  {' total spent · Member since '}
                  {customer.createdAt
                    ? new Date(customer.createdAt).toLocaleDateString(
                        'en-IN',
                        { month: 'short', year: 'numeric' }
                      )
                    : 'N/A'}
                </p>
              </div>
            </div>

            <button
                type="button"
                className="customer-deactivate-button"
                onClick={() => setShowDeactivateModal(true)}
            >
    {           isBlocked ? 'Activate Account' : 'Deactivate Account'}
           </button>
          </section>

          <div className="customer-details-grid">

            <section className="customer-details-card">
              <div className="customer-card-heading">
                <h2>Customer Details</h2>
                <span>PROFILE INFO</span>
              </div>

              <div className="customer-field">
                <label>Full Name</label>
                <p>{customer.name || 'Not available'}</p>
              </div>

              <div className="customer-field">
                <label>Email Address</label>
                <div className="customer-verified-row">
                  <p>{customer.email || 'Not available'}</p>
                  <span className="verified-badge">
                    {customer.isEmailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>

              <div className="customer-field">
                <label>Phone Number</label>
                <div className="customer-verified-row">
                  <p>{customer.phone || 'Not provided'}</p>
                  <span className="verified-badge">
                    {customer.phoneVerified ? 'Verified' : ''}
                  </span>
                </div>
              </div>

              <div className="customer-personal-fields">
                <div className="customer-field">
                  <label>Date of Birth</label>
                  <p>
                    {customer.dateOfBirth
                      ? new Date(customer.dateOfBirth).toLocaleDateString(
                          'en-GB'
                        )
                      : 'Not provided'}
                  </p>
                </div>

                <div className="customer-field">
                  <label>Gender</label>
                  <p>{customer.gender || 'Not provided'}</p>
                </div>
              </div>

              <div className="customer-address-heading">
                <h3>SAVED ADDRESSES</h3>
                <span>{addresses.length} locations</span>
              </div>

              {addresses.length > 0 ? (
                addresses.map((address, index) => (
                  <div className="customer-address" key={address._id || index}>
                    <div className="customer-address-title">
                      <h4>{address.label || 'Address'}</h4>
                      {address.isDefault && (
                        <span className="default-address-badge">
                          Default
                        </span>
                      )}
                    </div>

                    <p>
                      {[
                        address.streetAddress,
                        address.city,
                        address.state,
                        address.pinCode,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                ))
              ) : (
                <p className="customer-empty-text">
                  No saved addresses available.
                </p>
              )}
            </section>


          </div>
          {showDeactivateModal && (
  <div className="deactivate-modal-overlay">
    <div
      className="deactivate-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deactivate-modal-title"
    >
      <button
        type="button"
        className="deactivate-modal-close"
        onClick={() => setShowDeactivateModal(false)}
      >
        ×
      </button>

      <div className="deactivate-modal-warning">
        !
      </div>

      <h2 id="deactivate-modal-title">
        {isBlocked
          ? 'Activate Customer Account'
          : 'Deactivate Customer Account'}
      </h2>

      <p className="deactivate-modal-description">
        You are about to deactivate the account for this user.
        This action will affect their account access and any
        in-flight operations. Please confirm the details below
        before finalizing.
      </p>

      <div className="deactivate-customer-summary">
        <div>
          <span>Customer</span>
          <strong>{customer.name}</strong>
        </div>

        <div>
          <span>Customer ID</span>
          <strong>#{customer._id}</strong>
        </div>
      </div>

      <div className="deactivate-inflight-section">
        <h3>IN-FLIGHT PROCESSING</h3>

        <div className="deactivate-inflight-info">
          <strong>{customer.activeOrders ?? 0} Active Orders</strong>
          <span>
            {customer.activeOrders > 0
              ? 'Orders currently being processed'
              : 'No active orders'}
          </span>
        </div>
      </div>

      <div className="deactivate-modal-actions"
       style={{ position: 'relative', zIndex: 9999 }}
       >
        <button
          type="button"
          className="deactivate-cancel-button"
          onClick={() => setShowDeactivateModal(false)}
        >
          Cancel
        </button>
        {actionError && (
  <p className="deactivate-action-error" role="alert">
    {actionError}
  </p>
)}
<button
  type="button"
  className="deactivate-confirm-button"
  onClick={handleToggleCustomerStatus}
>
  {isUpdating
    ? 'Processing...'
    : isBlocked
      ? 'Activate Customer'
      : 'Deactivate Customer'}
</button>
      </div>
    </div>
  </div>
)}
        </main>
      </div>
    </div>
  );
}

export default AdminCustomerDetails;
