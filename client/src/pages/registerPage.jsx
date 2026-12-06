
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import './registerPage.css';
import {
  setupGoogleIdentity,
  clearGoogleCallback,
} from '../../../server/src/Context/googleIdentity';
import { validateRegisterName } from '../utils/registerValidation';

function RegisterPage() {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
  }, [navigate]);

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

    const trimmedName = formData.name.trim();

    const nameError = validateRegisterName(formData.name);

    if (nameError) {
        setFieldErrors({ name: nameError });
        return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (Array.isArray(result.errors)) {
          const newFieldErrors = {};

          result.errors.forEach(({ field, message }) => {
            if (field && message) {
              newFieldErrors[field] = message;
            }
          });

          setFieldErrors(newFieldErrors);
          setError('');
        } else {
          setError(result.message || 'Registration failed.');
        }

        return;
      }

      navigate('/verify-otp', {
        state: {
          email: formData.email.trim().toLowerCase(),
          expiresAt: result.expiresAt,
        },
      });
    } catch (error) {
      setError(error.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">
        <header className="register-heading">
          <h1>Create Account</h1>
          <p>Sign up to get started</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="register-field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              className={fieldErrors.name ? 'input-error' : ''}
              placeholder="e.g. Alex Morgan"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
            {fieldErrors.name && (
              <p className="register-field-error">{fieldErrors.name}</p>
            )}
          </div>

          <div className="register-field">
            <label htmlFor="email">Email Address</label>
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
            {fieldErrors.email && (
              <p className="register-field-error">{fieldErrors.email}</p>
            )}
          </div>

          <div className="register-field">
            <label htmlFor="phone">
              Phone Number <span>(Optional)</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              className={fieldErrors.phone ? 'input-error' : ''}
              placeholder="+91"
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
            />
            {fieldErrors.phone && (
              <p className="register-field-error">{fieldErrors.phone}</p>
            )}
          </div>

          <div className="register-field">
            <label htmlFor="password">Password</label>

            <div className="register-password-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className={fieldErrors.password ? 'input-error' : ''}
                placeholder="Enter your password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={8}
                pattern="\S{8,}"
                title="Use at least 8 characters and no spaces."
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {fieldErrors.password && (
              <p className="register-field-error">{fieldErrors.password}</p>
            )}
          </div>

          {error && <p className="register-error">{error}</p>}

          <p className="register-terms">
            By creating an account, you agree to our
            <strong> Terms of Service </strong>
            and <strong>Privacy Policy.</strong>
          </p>

          <button
            type="submit"
            className="register-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>

          <div className="register-divider">
            <span>OR</span>
          </div>

          <div
            ref={googleButtonRef}
            className="register-google-button"
          ></div>

          <p className="register-signin">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default RegisterPage;
