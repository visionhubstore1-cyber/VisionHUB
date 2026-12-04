
import { useState, useEffect } from 'react';
import AdminNavbar from '../components/AdminNavbar';
import AdminHeader from '../components/AdminHeader';
import './AdminProfile.css';

function AdminProfile() {
  const [admin, setAdmin] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  useEffect(() => {
    const fetchAdminProfile = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/admin/profile',
          {
            credentials: 'include',
          }
        );

        const data = await response.json();

        if (response.ok) {
          setAdmin(data.admin);
          setName(data.admin.name || '');
          setPhone(data.admin.phone || '');
        } else {
          setMessage(data.message || 'Unable to load profile.');
          setMessageType('error');
        }
      } catch (error) {
        setMessage('Something went wrong.');
        setMessageType('error');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminProfile();
  }, []);

  const handleEditClick = () => {
    setName(admin.name || '');
    setPhone(admin.phone || '');
    setSelectedImage(null);
    setMessage('');
    setMessageType('');
    setShowEdit(true);
  };

  const handleCloseModal = () => {
    if (saving || uploading) return;

    setShowEdit(false);
    setSelectedImage(null);
    setName(admin.name || '');
    setPhone(admin.phone || '');
    setMessage('');
    setMessageType('');
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    setMessage('');
    setMessageType('');

    if (!name.trim()) {
      setMessage('Name is required.');
      setMessageType('error');
      return;
    }

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      setMessage('Enter a valid 10-digit Indian mobile number.');
      setMessageType('error');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/admin/profile',
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Profile update failed.');
        setMessageType('error');
        return;
      }

      setAdmin((previous) => ({
        ...previous,
        ...data.admin,
      }));

      if (selectedImage) {
        setUploading(true);

        const formData = new FormData();
        formData.append('profileImage', selectedImage);

        const imageResponse = await fetch(
          'http://localhost:5000/api/admin/profile/image',
          {
            method: 'PUT',
            credentials: 'include',
            body: formData,
          }
        );

        const imageData = await imageResponse.json();

        if (!imageResponse.ok) {
          setMessage(imageData.message || 'Image upload failed.');
          setMessageType('error');
          return;
        }

        setAdmin((previous) => ({
          ...previous,
          profileImage: imageData.profileImage,
        }));
      }

      setShowEdit(false);
      setSelectedImage(null);
      setMessage('Profile updated successfully.');
      setMessageType('success');
    } catch (error) {
      setMessage('Something went wrong.');
      setMessageType('error');
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  return (
    <div className="admin-layout">
      <AdminNavbar />

      <div className="admin-main">
        <AdminHeader />

        <main className="admin-profile-content">
          <div className="admin-profile-heading">
            <h1>Admin Profile</h1>
            <p>View and manage your account information.</p>
          </div>

          {loading ? (
            <p>Loading profile...</p>
          ) : admin ? (
            <div className="admin-profile-card">
              <div className="admin-profile-photo">
                {admin.profileImage ? (
                  <img
                    src={admin.profileImage}
                    alt="Admin profile"
                  />
                ) : (
                  admin.name?.charAt(0).toUpperCase()
                )}
              </div>

              <div className="admin-profile-details">
                <div className="admin-profile-detail">
                  <label>Full Name</label>
                  <p>{admin.name}</p>
                </div>

                <div className="admin-profile-detail">
                  <label>Email Address</label>
                  <p>{admin.email}</p>
                </div>

                <div className="admin-profile-detail">
                  <label>Phone Number</label>
                  <p>{admin.phone || 'Not added'}</p>
                </div>

                <div className="admin-profile-detail">
                  <label>Role</label>
                  <p>{admin.role}</p>
                </div>
              </div>

              {message && !showEdit && (
                <p className={`admin-profile-message ${messageType}`}>
                  {message}
                </p>
              )}

              <button
                type="button"
                className="admin-profile-edit-btn"
                onClick={handleEditClick}
              >
                Edit Profile
              </button>
            </div>
          ) : (
            <p>Unable to load admin profile.</p>
          )}

          {showEdit && (
            <div
              className="admin-profile-modal-overlay"
              onClick={handleCloseModal}
            >
              <div
                className="admin-profile-modal"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="admin-profile-modal-header">
                  <h2>Edit Profile</h2>

                  <button
                    type="button"
                    className="admin-profile-close"
                    onClick={handleCloseModal}
                    disabled={saving || uploading}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleUpdateProfile}>
                  <div className="admin-profile-field">
                    <label>Profile Image</label>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setSelectedImage(e.target.files[0] || null)
                      }
                    />
                  </div>

                  <div className="admin-profile-field">
                    <label>Full Name</label>

                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="admin-profile-field">
                    <label>Email Address</label>

                    <input
                      type="email"
                      value={admin.email || ''}
                      disabled
                    />
                  </div>

                  <div className="admin-profile-field">
                    <label>Phone Number</label>

                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number"
                    />
                  </div>

                  <div className="admin-profile-field">
                    <label>Role</label>

                    <input
                      type="text"
                      value={admin.role || ''}
                      disabled
                    />
                  </div>

                  {message && (
                    <p className={`admin-profile-message ${messageType}`}>
                      {message}
                    </p>
                  )}

                  <div className="admin-profile-modal-actions">
                    <button
                      type="button"
                      className="admin-profile-cancel-btn"
                      onClick={handleCloseModal}
                      disabled={saving || uploading}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={saving || uploading}
                    >
                      {uploading
                        ? 'Uploading Image...'
                        : saving
                          ? 'Saving...'
                          : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminProfile;
