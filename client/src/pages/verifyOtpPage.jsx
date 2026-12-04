
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import './verifyOtpPage.css';

function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const inputRefs = useRef([]);

  const email = location.state?.email || '';
  const [expiresAt, setExpiresAt] = useState(
    location.state?.expiresAt || null
  );
  const [code, setCode] = useState(['', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!expiresAt) {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const expiryTime = new Date(expiresAt).getTime();
      const remaining = Math.max(
        0,
        Math.ceil((expiryTime - Date.now()) / 1000)
      );

      setSecondsLeft(remaining);
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);

    return () => clearInterval(timerId);
  }, [expiresAt]);

  const handleCodeChange = (index, event) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1);

    setCode((previousCode) => {
      const nextCode = [...previousCode];
      nextCode[index] = digit;
      return nextCode;
    });

    if (digit && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!email) {
      setError('Registration email missing. Please register again.');
      return;
    }

    const otp = code.join('');

    if (otp.length !== 4) {
      setError('Please enter all 4 digits.');
      return;
    }

    setIsVerifying(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/verify-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, code: otp }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || 'OTP verification failed.');
      }

      navigate('/home');
    } catch (error) {
      setError(error.message || 'OTP verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setMessage('');

    if (!email) {
      setError('Registration email missing. Please register again.');
      return;
    }

    setIsResending(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/resend-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || 'Could not resend the code.');
      }

      setExpiresAt(result.expiresAt);
      setCode(['', '', '', '']);
      setMessage(result.message);
      inputRefs.current[0]?.focus();
    } catch (error) {
      setError(error.message || 'Could not resend the code.');
    } finally {
      setIsResending(false);
    }
  };

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <main className="otp-page">
      <div className="otp-content">
        <div className="otp-top-links">
          <Link to="/login">← Back to Sign In</Link>
          <span>● STEP 02 OF 02</span>
        </div>

        <section className="otp-card">
          <div className="otp-badges">
            <span className="otp-mail-icon" aria-hidden="true">✉</span>
            <span className="otp-secure-badge">🔒 Secure Session</span>
          </div>

          <h1>Enter Verification Code</h1>

          <p className="otp-description">
            We've sent a 4-digit one-time password (OTP) to
          </p>

          <p className="otp-email">{email || 'your email'}</p>

          <Link className="otp-change-email" to="/register">
            Change email address
          </Link>

          <form onSubmit={handleVerify}>
            <div className="otp-label-row">
              <label>4-Digit Passcode</label>
              <span>Numeric only</span>
            </div>

            <div className="otp-inputs">
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  aria-label={`OTP digit ${index + 1}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(event) => handleCodeChange(index, event)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                />
              ))}
            </div>

            <p className="otp-inbox-note">
              Check your inbox or spam folder.
            </p>

            {error && <p className="otp-error">{error}</p>}
            {message && <p className="otp-message">{message}</p>}

            <div className="otp-resend-row">
              <span>
                {secondsLeft > 0
                  ? `Resend available in ${minutes}:${seconds}`
                  : 'You can request a new code'}
              </span>

              <button
                type="button"
                onClick={handleResend}
                disabled={secondsLeft > 0 || isResending}
              >
                {isResending ? 'Sending...' : 'Resend Code'}
              </button>
            </div>

            <button
              type="submit"
              className="otp-confirm-button"
              disabled={isVerifying}
            >
              {isVerifying ? 'Confirming...' : 'Confirm & Sign In'}
              {!isVerifying && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="otp-footer-note">
            Secure email verification
          </p>
        </section>
      </div>
    </main>
  );
}

export default VerifyOtpPage;