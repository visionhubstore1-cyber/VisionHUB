
import './AdminLogin.css';
import { useState } from 'react';
import { useNavigate } from 'react-router';

function AdminLogin() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/admin/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const validationMessage = result.errors?.[0]?.msg;

        throw new Error(
          validationMessage || result.message || 'Admin login failed.'
        );
      }

      navigate('/admin/dashboard');

    } catch (error) {
      setError(error.message || 'Admin login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-container">

        <div className="admin-login-brand">
          <h1>VisionHUB</h1>
          <span>ADMIN</span>
        </div>

        <h2>Admin Portal Login</h2>

        <form onSubmit={handleSubmit}>

          <div className="admin-form-group">
            <label htmlFor="adminEmail">
              Admin Email Address
            </label>

            <input
              type="email"
              id="adminEmail"
              name="email"
              placeholder="Enter admin email"
              autoComplete="username"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="admin-form-group">

            <div className="admin-password-heading">
              <label htmlFor="adminPassword">
                Portal Master Password
              </label>

              <button type="button">
                Forgot Admin Password?
              </button>
            </div>

            <div className="admin-password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                id="adminPassword"
                name="password"
                placeholder="Enter password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

          </div>

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <label className="admin-remember">
            <input type="checkbox" />
            Remember this workstation session for 12 hours.
          </label>

          <button
            type="submit"
            className="admin-login-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Enter Portal'}
          </button>

        </form>

      </div>
    </main>
  );
}

export default AdminLogin;
