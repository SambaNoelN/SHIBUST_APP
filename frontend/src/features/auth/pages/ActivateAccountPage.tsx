import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import api from '../../../services/api';
import BrandLogo from '../../../components/BrandLogo';

export default function ActivateAccountPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activated, setActivated] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (password.length < 12) {
      setError('Your password must be at least 12 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/activate', { token, password });
      setActivated(true);
    } catch (requestError: unknown) {
      const responseError = requestError as {
        response?: { data?: { message?: string | string[] } };
      };
      const message = responseError.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message ?? 'Unable to activate your account.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="activation-title">
        <div className="login-brand">
          <BrandLogo />
          <div>
            <h1 id="activation-title">SHIBUST</h1>
            <span>Management System</span>
          </div>
        </div>

        {activated ? (
          <>
            <h2>Account activated</h2>
            <p className="login-subtitle">
              Your password is set. Sign in to open your student portal.
            </p>
            <Link className="primary-button activation-login-link" to="/login">
              Go to sign in
            </Link>
          </>
        ) : !token ? (
          <>
            <h2>Invalid activation link</h2>
            <p className="login-subtitle">
              This link is missing its activation token. Contact your
              administrator for a new invitation.
            </p>
            <Link className="activation-text-link" to="/login">
              Return to sign in
            </Link>
          </>
        ) : (
          <>
            <h2>Activate your account</h2>
            <p className="login-subtitle">
              Choose a password with at least 12 characters.
            </p>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="form-field">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="confirm-password">Confirm password</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>

              <button
                className="primary-button login-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Activating...' : 'Set password and activate'}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
