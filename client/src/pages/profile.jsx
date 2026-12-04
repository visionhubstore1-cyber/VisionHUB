
import { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router';
import Navbar from '../components/navbar';
import ProfileNav from '../components/profileNav';
import './profile.css';
import { Eye, EyeOff } from 'lucide-react';
import authContext from '../Context/authContext';

function Profile() {
  const { user, refreshUser, logoutUser } = useContext(authContext);
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [errors, setErrors] = useState({});

  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
  });

  const [profileMessage, setProfileMessage] = useState({
    type: '',
    text: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailForm, setEmailForm] = useState({
    email: '',
    code: '',
  });
  const [emailMessage, setEmailMessage] = useState({
    type: '',
    text: '',
  });

  useEffect(() => {
    if (!user) return;

    const nameParts = user.name.trim().split(' ');

    setEditForm({
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' '),
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth
        ? user.dateOfBirth.slice(0, 10)
        : '',
      gender: user.gender || '',
    });
  }, [user]);

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    if (name === 'phone') {
      const numbersOnly = value.replace(/\D/g, '').slice(0, 10);

      if (numbersOnly.length > 0 && !/^[6-9]/.test(numbersOnly)) {
        return;
      }

      setEditForm((prev) => ({
        ...prev,
        phone: numbersOnly,
      }));
    } else {
      setEditForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePasswordUpdate = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setProfileMessage({
        type: 'error',
        text: 'New password and confirm password do not match.',
      });
      return;
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/change-password',
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password update failed.');
      }

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setProfileMessage({
        type: 'success',
        text: 'Password changed successfully.',
      });
    } catch (error) {
      setProfileMessage({
        type: 'error',
        text: error.message,
      });
    }
  };

  const handleEmailFormChange = (e) => {
    const { name, value } = e.target;

    setEmailForm((prev) => ({
      ...prev,
      [name]: name === 'email' ? value : value.replace(/\D/g, '').slice(0, 4),
    }));

    setEmailMessage({
      type: '',
      text: '',
    });
  };

  const closeEmailModal = () => {
    if (emailLoading) return;

    setShowEmailModal(false);
    setEmailOtpSent(false);
    setEmailForm({
      email: '',
      code: '',
    });
    setEmailMessage({
      type: '',
      text: '',
    });
  };

  const handleRequestEmailOtp = async () => {
    const email = emailForm.email.trim().toLowerCase();

    if (!email) {
      setEmailMessage({
        type: 'error',
        text: 'Please enter your new email address.',
      });
      return;
    }

    try {
      setEmailLoading(true);

      const response = await fetch(
        'http://localhost:5000/api/auth/change-email/request',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send verification OTP.');
      }

      setEmailForm((prev) => ({
        ...prev,
        email,
      }));

      setEmailOtpSent(true);

      setEmailMessage({
        type: 'success',
        text: data.message || 'Verification OTP sent to your new email.',
      });
    } catch (error) {
      setEmailMessage({
        type: 'error',
        text: error.message,
      });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!/^\d{4}$/.test(emailForm.code)) {
      setEmailMessage({
        type: 'error',
        text: 'Enter the 4-digit verification code.',
      });
      return;
    }

    try {
      setEmailLoading(true);

      const response = await fetch(
        'http://localhost:5000/api/auth/change-email/verify',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: emailForm.email.trim().toLowerCase(),
            code: emailForm.code,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Email verification failed.');
      }

      await refreshUser();

      setShowEmailModal(false);
      setEmailOtpSent(false);
      setEmailForm({
        email: '',
        code: '',
      });
      setEmailMessage({
        type: '',
        text: '',
      });

      setProfileMessage({
        type: 'success',
        text: data.message || 'Email changed successfully.',
      });
    } catch (error) {
      setEmailMessage({
        type: 'error',
        text: error.message,
      });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleCancelEdit = () => {
    const nameParts = user.name.trim().split(' ');

    setEditForm({
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' '),
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth
        ? user.dateOfBirth.slice(0, 10)
        : '',
      gender: user.gender || '',
    });

    setIsEditing(false);
  };

  const validateName = () => {
    const newErrors = {};

    const firstName = editForm.firstName.trim().replace(/\s+/g, ' ');
    const lastName = editForm.lastName.trim().replace(/\s+/g, ' ');

    const nameRegex = /^[A-Za-z]+(?: [A-Za-z]+)*$/;

    if (!firstName) {
      newErrors.firstName = 'First name is required.';
    } else if (firstName.length < 2) {
      newErrors.firstName = 'First name must contain at least 2 characters.';
    } else if (!nameRegex.test(firstName)) {
      newErrors.firstName = 'Only letters and spaces are allowed.';
    }

    if (lastName && lastName.length < 2) {
      newErrors.lastName = 'Last name must contain at least 2 characters.';
    } else if (lastName && !nameRegex.test(lastName)) {
      newErrors.lastName = 'Only letters and spaces are allowed.';
    }

    if (`${firstName} ${lastName}`.trim().length > 50) {
      newErrors.lastName = 'Full name must not exceed 50 characters.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleProfileUpdate = async () => {
    if (!validateName()) {
      return;
    }

    const name = `${editForm.firstName.trim()} ${editForm.lastName.trim()}`.trim();

    if (editForm.dateOfBirth) {
      const dob = new Date(`${editForm.dateOfBirth}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (isNaN(dob.getTime()) || dob > today) {
        setErrors((prev) => ({
          ...prev,
          dateOfBirth: 'Enter a valid date of birth.',
        }));
        return;
      }
    }

    if (!/^[6-9]\d{9}$/.test(editForm.phone)) {
      setProfileMessage({
        type: 'error',
        text: 'Enter a valid 10-digit Indian mobile number.',
      });
      return;
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/profile',
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            phone: editForm.phone,
            dateOfBirth: editForm.dateOfBirth,
            gender: editForm.gender,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed.');
      }

      await refreshUser();

      setIsEditing(false);

      setProfileMessage({
        type: 'success',
        text: 'Profile updated successfully.',
      });
    } catch (error) {
      setProfileMessage({
        type: 'error',
        text: error.message,
      });
    }
  };

  const handleLogout = async () => {
    const success = await logoutUser();

    if (success) {
      navigate('/login');
    }
  };

  const handleDeleteAddress = async (addressId) => {
    if (deleteConfirmId !== addressId) {
      setDeleteConfirmId(addressId);
      setDeleteMessage('');
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/addresses/${addressId}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete address');
      }

      await refreshUser();

      setDeleteMessage('Address deleted successfully.');
      setDeleteConfirmId(null);
    } catch (error) {
      setDeleteMessage(error.message);
      setDeleteConfirmId(null);
    }
  };

  return (
    <main className="profile-page">
      <Navbar user={user} />

      <div className="profile-container">
        <div className="profile-breadcrumb">
          Home / Account / <strong>User Profile</strong>
        </div>

        <div className="profile-heading">
          <div>
            <h1>My Profile</h1>
            <p>
              Manage your personal details, password security,
              and delivery addresses
            </p>
          </div>

          <span className="profile-customer-status">
            ● Verified Customer
          </span>
        </div>

        <div className="profile-main-layout">
          <ProfileNav
            user={user}
            activeItem="Personal Information"
            onLogout={handleLogout}
          />

          <section className="profile-details">
            <div className="profile-info-card">
              {profileMessage.text && (
                <p className={`profile-message ${profileMessage.type}`}>
                  {profileMessage.text}
                </p>
              )}

              <div className="profile-card-heading">
                <h2>Personal Information</h2>

                {!isEditing && (
                  <button type="button" onClick={() => setIsEditing(true)}>
                    Edit Profile
                  </button>
                )}
              </div>

              <div className="profile-form-grid">
                <div className="profile-field">
                  <label>First Name</label>
                  <input
                    className={errors.firstName ? 'input-error' : ''}
                    name="firstName"
                    value={
                      isEditing
                        ? editForm.firstName
                        : user?.name?.trim().split(' ')[0] || ''
                    }
                    onChange={handleEditChange}
                    readOnly={!isEditing}
                  />

                  {errors.firstName && (
                    <p className="field-error">{errors.firstName}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Last Name</label>
                  <input
                    className={errors.lastName ? 'input-error' : ''}
                    name="lastName"
                    value={
                      isEditing
                        ? editForm.lastName
                        : user?.name?.trim().split(' ').slice(1).join(' ') || ''
                    }
                    onChange={handleEditChange}
                    readOnly={!isEditing}
                  />

                  {errors.lastName && (
                    <p className="field-error">{errors.lastName}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Email Address</label>
                  <input value={user?.email || ''} readOnly />
                </div>

                <div className="profile-field">
                  <label>Phone Number</label>
                  <input
                    name="phone"
                    type="tel"
                    value={editForm.phone}
                    onChange={handleEditChange}
                    readOnly={!isEditing}
                    inputMode="numeric"
                    maxLength={10}
                  />
                </div>

                <div className="profile-field">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={editForm.dateOfBirth}
                    onChange={handleEditChange}
                    max={new Date().toISOString().split('T')[0]}
                    readOnly={!isEditing}
                  />

                  {errors.dateOfBirth && (
                    <p className="field-error">{errors.dateOfBirth}</p>
                  )}
                </div>

                <div className="profile-field">
                  <label>Gender</label>
                  <select
                    name="gender"
                    value={editForm.gender}
                    onChange={handleEditChange}
                    disabled={!isEditing}
                  >
                    <option value="">select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                {isEditing && (
                  <div className="profile-edit-actions">
                    <button type="button" onClick={handleProfileUpdate}>
                      Save Changes
                    </button>

                    <button type="button" onClick={handleCancelEdit}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="profile-email-section">
              <div className="profile-card-heading">
                <div>
                  <h2>Change Email</h2>
                  <p>Update your email address using OTP verification.</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEmailForm({ email: '', code: '' });
                    setEmailOtpSent(false);
                    setEmailMessage({ type: '', text: '' });
                    setShowEmailModal(true);
                  }}
                >
                  Change Email
                </button>
              </div>
            </div>

            <div className="profile-password-section">
              <h2>Change Password</h2>

              <div className="profile-info-card">
                <div className="profile-field">
                  <label>Current Password</label>

                  <div className="password-input-wrapper">
                    <input
                      type={showPasswords.current ? 'text' : 'password'}
                      placeholder="Enter current password"
                      name="currentPassword"
                      value={passwordForm.currentPassword}
                      onChange={handlePasswordChange}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({
                          ...prev,
                          current: !prev.current,
                        }))
                      }
                    >
                      {showPasswords.current ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="profile-field">
                  <label>New Password</label>

                  <div className="password-input-wrapper">
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      name="newPassword"
                      value={passwordForm.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter new password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({
                          ...prev,
                          new: !prev.new,
                        }))
                      }
                    >
                      {showPasswords.new ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <p className="profile-password-hint">
                  Minimum 8 characters, space not allowed
                </p>

                <div className="profile-field">
                  <label>Confirm New Password</label>

                  <div className="password-input-wrapper">
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      name="confirmPassword"
                      value={passwordForm.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Confirm new password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({
                          ...prev,
                          confirm: !prev.confirm,
                        }))
                      }
                    >
                      {showPasswords.confirm ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="profile-update-button"
                  onClick={handlePasswordUpdate}
                >
                  Update password
                </button>
              </div>
            </div>

            <div className="profile-address-section">
              <div className="profile-card-heading">
                <h2>Delivery Addresses</h2>
                <button
                  type="button"
                  onClick={() => navigate('/address')}
                >
                  + Add New Address
                </button>
              </div>

              <div className="profile-address-grid">
                {user?.addresses?.length > 0 ? (
                  user.addresses.map((address, index) => (
                    <div className="profile-address-card" key={index}>
                      {address.isDefault && (
                        <span className="profile-default-label">
                          DEFAULT
                        </span>
                      )}

                      <h3>{address.recipientName}</h3>
                      <p>{address.phone}</p>
                      <p>
                        {address.addressLine}, {address.city},
                        {address.state} - {address.postalCode}
                      </p>
                      <p>{address.country}</p>
                      <p>{address.addressType}</p>

                      <div className="profile-address-action">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('/address', { state: { address } })
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(address._id)}
                        >
                          Delete
                        </button>

                        {deleteConfirmId === address._id && (
                          <div className="delete-modal-overlay">
                            <div className="delete-modal-card">
                              <h2>Delete Address?</h2>
                              <p>
                                Are you sure you want to delete this address?
                              </p>

                              {deleteMessage && <p>{deleteMessage}</p>}

                              <div className="delete-modal-actions">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteAddress(deleteConfirmId)
                                  }
                                >
                                  Yes, Delete
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteConfirmId(null);
                                    setDeleteMessage('');
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="profile-empty-address">
                    No delivery addresses added yet.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {showEmailModal && (
        <div className="email-modal-overlay">
          <div className="email-modal-card">
            <button
              type="button"
              className="email-modal-close"
              onClick={closeEmailModal}
              disabled={emailLoading}
            >
              ×
            </button>

            <h2>Change Email Address</h2>

            <p>
              Enter your new email address. We will send a verification code
              to that address.
            </p>

            {emailMessage.text && (
              <p className={`email-modal-message ${emailMessage.type}`}>
                {emailMessage.text}
              </p>
            )}

            <div className="profile-field">
              <label>New Email Address</label>
              <input
                type="email"
                name="email"
                value={emailForm.email}
                onChange={handleEmailFormChange}
                placeholder="Enter your new email"
                disabled={emailOtpSent || emailLoading}
              />
            </div>

            {!emailOtpSent ? (
              <button
                type="button"
                className="profile-update-button"
                onClick={handleRequestEmailOtp}
                disabled={emailLoading}
              >
                {emailLoading ? 'Sending...' : 'Send OTP'}
              </button>
            ) : (
              <>
                <div className="profile-field">
                  <label>Verification Code</label>
                  <input
                    type="text"
                    name="code"
                    value={emailForm.code}
                    onChange={handleEmailFormChange}
                    placeholder="Enter 4-digit OTP"
                    inputMode="numeric"
                    maxLength={4}
                    disabled={emailLoading}
                  />
                </div>

                <button
                  type="button"
                  className="profile-update-button"
                  onClick={handleVerifyEmailOtp}
                  disabled={emailLoading}
                >
                  {emailLoading ? 'Verifying...' : 'Verify and Change Email'}
                </button>
              </>
            )}

            <button
              type="button"
              className="email-modal-cancel"
              onClick={closeEmailModal}
              disabled={emailLoading}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default Profile;
