import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router';
import "./resetPassword.css"
function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const resetToken = location.state?.resetToken;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!resetToken) {
      setError('Session expired. Please verify OTP again.');
      return;
    }

    if (newPassword.length < 8 || /\s/.test(newPassword)) {
      setError('Password must have at least 8 characters and no spaces.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/reset-password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resetToken, newPassword }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Password reset failed.');
      }

      navigate('/password-reset-success');
    } catch (error) {
      setError(error.message);
    }
  };

  return (
  <main className="reset-password-page">
    <section className="reset-password-card">
      <p className="reset-password-label">VISIONHUB ID • SECURITY</p>

      <h1>Create New Password</h1>

      <p className="reset-password-description">
        Your identity has been verified. Enter a new, secure password
        for your VisionHUB account.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="newPassword">New Password</label>
        <input
          id="newPassword"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Enter new password"
          required
        />

        <div className="reset-password-requirements">
          **PASSWORD REQUIREMENTS**
          <ul>
            <li>Minimum 8 characters</li>
            <li>No spaces allowed</li>
          </ul>
        </div>

        <label htmlFor="confirmPassword">Confirm New Password</label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm new password"
          required
        />

        {error && (
          <p className="reset-password-error">{error}</p>
        )}

        <button
          type="submit"
          className="reset-password-submit"
        >
          Reset Password & Sign In
        </button>
      </form>

      <Link to="/login" className="reset-password-back">
        Back to Sign In
      </Link>
    </section>
  </main>
);
  
}

export default ResetPassword;