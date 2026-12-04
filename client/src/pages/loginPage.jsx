
import { useState, useEffect, useRef, useContext } from 'react';
import { Link, useNavigate } from 'react-router';
import './loginPage.css';
import authContext from '../Context/authContext';
import { setupGoogleIdentity, clearGoogleCallback } from '../../../server/src/Context/googleIdentity';

function LoginPage() {
  const navigate = useNavigate();
  const { refreshUser } = useContext(authContext);
  const googleButtonRef = useRef(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      setError('Google sign-in is not configured.');
      return;
    }

    let attempts = 0;
    let timerId;

    const handleGoogleResponse = async (googleResponse) => {
      const credential = googleResponse?.credential;

      if (!credential) {
        setError('Google sign-in failed. Please try again.');
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ credential }),
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(result.message || 'Google sign-in failed.');
        }

        await refreshUser();
        navigate('/home');
      } catch (error) {
        setError(error.message || 'Google sign-in failed.');
      }
    };

    const setupGoogleButton = () => {
      const googleId = setupGoogleIdentity(clientId, handleGoogleResponse);

      if (!googleId) {
        if (attempts >= 50) {
          setError('Google sign-in could not load. Refresh the page.');
          return;
        }

        attempts += 1;
        timerId = setTimeout(setupGoogleButton, 100);
        return;
      }

      const buttonElement = googleButtonRef.current;
      if (!buttonElement) return;

      googleId.renderButton(buttonElement, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: Math.min(400, buttonElement.clientWidth || 400),
      });
    };

    setupGoogleButton();

    return () => {
      clearTimeout(timerId);
      clearGoogleCallback(handleGoogleResponse);
      googleButtonRef.current?.replaceChildren();
    };
  }, [navigate, refreshUser]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setFieldErrors((previousErrors) => ({
      ...previousErrors,
      [name]: '',
    }));

    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (result.errors?.length) {
          const errors = {};

          result.errors.forEach((item) => {
            errors[item.field] = item.message;
          });

          setFieldErrors(errors);
          return;
        }

        setError(result.message || 'Login failed.');
        return;
      }

      await refreshUser();
      navigate('/home');
    } catch (error) {
      setError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <span>Vision</span>
          <span>HUB</span>
        </div>

        <header className="login-heading">
          <h1>Sign In</h1>
          <p>Welcome back. Enter your credentials to access your account.</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="email">Email Address</label>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
              </span>
              <input
                id="email"
                name="email"
                type="email"
                className={fieldErrors.email ? 'input-error' : ''}
                placeholder="name@example.com"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="field-error">{fieldErrors.email}</p>
            )}
          </div>

          <div className="login-field">
            <div className="login-label-row">
              <label htmlFor="password">Password</label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="8" cy="15" r="4" />
                  <path d="m11 12 9-9 2 2-2 2 2 2-3 3-2-2-3 3" />
                </svg>
              </span>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className={fieldErrors.password ? 'input-error' : ''}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="field-error">{fieldErrors.password}</p>
            )}
          </div>

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" className="login-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>

        <div className="login-divider">
          <span>OR</span>
        </div>

        <div ref={googleButtonRef} className="login-google-button"></div>

        <p className="login-signup">
          Don’t have an account? <Link to="/register">Sign up</Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
