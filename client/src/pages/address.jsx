
import { useEffect, useState,useContext} from 'react';
import { useLocation, useNavigate } from 'react-router';
import Navbar from '../components/navbar';
import { validateAddress } from "../utils/addressValidation";
import './address.css';
import authContext from '../Context/authContext';

function Address() {
  const {refreshUser}=useContext(authContext)
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  const address = location.state?.address;
  const isEditing = Boolean(address);

  const [formData, setFormData] = useState({
    recipientName: address?.recipientName || '',
    phone: address?.phone || '',
    addressLine: address?.addressLine || '',
    city: address?.city || '',
    state: address?.state || '',
    postalCode: address?.postalCode || '',
    country: address?.country || 'India',
    addressType:
      address?.addressType === 'Other'
        ? 'Other'
        : address?.addressType || 'Home',
    isDefault: address?.isDefault || false,
  });


  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/auth/me',
          {
            method: 'GET',
            credentials: 'include',
          }
        );

        if (!response.ok) return;

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        console.error('Failed to fetch user:', error);
      }
    };

    fetchCurrentUser();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };


      const handleSubmit = async (e) => {
      e.preventDefault();

      const validationErrors = validateAddress(formData);
      setErrors(validationErrors);

      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setError('');
      setLoading(true);

      try {
        const url = isEditing
          ? `http://localhost:5000/api/addresses/${address._id}`
          : 'http://localhost:5000/api/addresses';

        const response = await fetch(url, {
          method: isEditing ? 'PUT' : 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });

        const data = await response.json();

        if (!response.ok) {
          if (Array.isArray(data.errors)) {
            const backendErrors = {};

            data.errors.forEach((item) => {
              backendErrors[item.field || item.path] =
                item.message || item.msg;
            });

            setErrors(backendErrors);
          } else {
            setError(data.message || 'Unable to save address.');
          }

          return;
        }

        await refreshUser();
        navigate('/profile');
      } catch (error) {
        setError('Unable to save address. Please try again.');
      } finally {
        setLoading(false);
      }
    };
  return (
    <>
      <Navbar user={user} />

      <main className="change-address-page">


        <div className="change-address-heading">
          <div>
           <h1>{isEditing ? 'Edit Address' : 'Add Address'}</h1>
            <p>
              Update your delivery address to ensure your eyewear
              orders reach you seamlessly.
            </p>
          </div>

          <span className="verified-customer">
            Verified Customer ID
          </span>
        </div>

  
          <section className="change-address-content">

            <form
              className="address-form-card"
              onSubmit={handleSubmit}
              noValidate
            >

              <div className="address-form-heading">
                <h2>Address Details</h2>
                <p>
                  Enter your delivery address details below.
                </p>
              </div>

              {error && (
                <p className="address-error">{error}</p>
              )}

              
              <div className="address-form-grid">

                <div className="address-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="recipientName"
                    value={formData.recipientName}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                  {errors.recipientName && (
                    <p className="address-field-error">{errors.recipientName}</p>
                  )}                  
                </div>

                <div className="address-field">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                  {errors.phone && (
                    <p className="address-field-error">{errors.phone}</p>
                  )}                  
                </div>

              
                <div className="address-field full-width">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    placeholder="Email address"
                    readOnly
                  />
                </div>

                <div className="address-field full-width">
                  <label>Address Line 1</label>
                  <input
                    type="text"
                    name="addressLine"
                    value={formData.addressLine}
                    onChange={handleChange}
                    placeholder="House number, street name"
                    required
                  />
                  {errors.AddressLine && (
                    <p className="address-field-error">{errors.AddressLine}</p>
                  )}                  
                </div>

              
                <div className="address-field">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    required
                  />
                  {errors.city && (
                    <p className="address-field-error">{errors.city}</p>
                  )}                  
                </div>

              
                <div className="address-field">
                  <label>State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    required
                  />
                  {errors.state && (
                    <p className="address-field-error">{errors.state}</p>
                  )}                  
                </div>

                
                <div className="address-field">
                  <label>ZIP / Postal Code</label>
                  <input
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleChange}
                    placeholder="Enter postal code"
                    required
                  />
                  {errors.postalCode && (
                      <p className="address-field-error">{errors.postalCode}</p>
                    )}
                </div>

              
                <div className="address-field">
                  <label>Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    placeholder="Enter country"
                    required
                  />
                    {errors.country && (
                      <p className="address-field-error">{errors.country}</p>
                    )}                  
                </div>

              </div>

             
              <div className="address-type-section">
                <h3>Address Type</h3>

                <div className="address-type-options">

                  <label>
                    <input
                      type="radio"
                      name="addressType"
                      value="Home"
                      checked={formData.addressType === 'Home'}
                      onChange={handleChange}
                    />
                    Home
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="addressType"
                      value="Work"
                      checked={formData.addressType === 'Work'}
                      onChange={handleChange}
                    />
                    Work
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="addressType"
                      value="Other"
                      checked={formData.addressType === 'Other'}
                      onChange={handleChange}
                    />
                    Office
                  </label>

                </div>
              </div>

              {/* Default Address */}
              <div className="default-address-option">
                <label>
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={formData.isDefault}
                    onChange={handleChange}
                  />
                  Make Default Address
                </label>
              </div>

              {/* Form Buttons */}
              <div className="address-form-actions">

                <button
                  type="button"
                  className="address-cancel-button"
                  onClick={() => navigate('/profile')}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="address-save-button"
                  disabled={loading}
                >
                  {loading
                    ? 'Saving...'
                    : isEditing
                      ? 'Update Address'
                      : 'Save Address'}
                </button>

              </div>

            </form>

          </section>

        

      </main>
    </>
  );
}

export default Address;
