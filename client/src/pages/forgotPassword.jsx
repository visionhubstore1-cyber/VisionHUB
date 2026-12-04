import { useState } from 'react';
import { Link,useNavigate } from 'react-router';
import './forgotPassword.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
const [message, setMessage] = useState('');
const [isSubmitting, setIsSubmitting] = useState(false);
const navigate=useNavigate();
const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  setMessage('');
  setIsSubmitting(true);

  try {
    const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to send OTP.');
    }

    setMessage(data.message);
    navigate('/verify-reset-otp',{
        state:{
            email:email.trim().toLowerCase(),
            expiresAt :data.expiresAt,
        }
    });
  } catch (error) {
    setError(error.message);
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <main className="forgot-password-page">
      <section className="forgot-password-card">
        <h1>Forgot Password?</h1>
        <p>Enter your registered email address to reset your password.</p>

        <form onSubmit={handleSubmit}>
         <label htmlFor="email">Email Address</label>
            <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
            />

             {error && <p className="forgot-error">{error}</p>}
             {message && <p className="forgot-success">{message}</p>}

            <button type="submit" disabled={isSubmitting}>
                 {isSubmitting ? 'Sending OTP...' : 'Continue'}
            </button>
        </form>
        <Link to="/login">Back to Login</Link>
      </section>
    </main>
  );
}

export default ForgotPassword;