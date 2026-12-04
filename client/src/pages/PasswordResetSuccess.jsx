import { Link } from 'react-router';
import './passwordResetSuccess.css';
function PasswordResetSuccess() {
  return (
    <main className="password-success-page">
      <section className="password-success-card">
        <p className="password-success-label">
          PASSWORD RESET COMPLETED
        </p>

        <div className="password-success-icon">✓</div>

        <h1>
          Password Reset
          <br />
          Successfully
        </h1>

        <p className="password-success-description">
          Your password has been successfully updated. Your account
          and VisionHUB orders are now secured. You can now log in
          with your new credentials.
        </p>

        <p className="password-success-note">
          Your password has been updated successfully.
        </p>

        <Link
          to="/login"
          className="password-success-login"
        >
          Continue to Sign In
        </Link>

        <Link
          to="/home"
          className="password-success-home"
        >
          Go to Homepage
        </Link>

        <p className="password-success-support">
          Need assistance? Contact VisionHUB Support
        </p>

        <p className="password-success-footer">
          256-BIT SSL ENCRYPTED • END-TO-END ACCOUNT PROTECTION
        </p>
      </section>
    </main>
  );
}

export default PasswordResetSuccess;