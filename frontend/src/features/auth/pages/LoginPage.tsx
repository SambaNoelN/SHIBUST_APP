import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../AuthContext";
import BrandLogo from "../../../components/BrandLogo";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(identifier.trim(), password);
      const destination =
        (location.state as { from?: { pathname?: string } } | null)?.from
          ?.pathname ?? "/";
      navigate(destination, { replace: true });
    } catch (requestError: unknown) {
      const responseError = requestError as {
        response?: { data?: { message?: string } };
      };
      setError(
        responseError.response?.data?.message ??
          "Unable to sign in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-shell" aria-label="SHIBUST sign in">
        <aside className="login-school-panel">
          <div className="login-school-pattern" aria-hidden="true" />
          <div className="login-school-content">
            <BrandLogo className="login-school-logo" />
            <p className="login-school-kicker">SOLIDARITY HIGHER INSTITUTION</p>
            <h1>Of Business Science and Technology</h1>
            <p className="login-school-tagline">
              Igniting Minds · Inspiring Future
            </p>
          </div>
          <div className="login-school-footer">
            <span>Student Portal</span>
            <span>Profiles · Results · Academic Records</span>
          </div>
        </aside>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-brand">
            <div>
              <h1 id="login-title">Welcome back</h1>
              <span>Sign in to your SHIBUST account</span>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="identifier">Email address or matricule</label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                placeholder="Enter your email or matricule"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                minLength={8}
                required
              />
            </div>

            <button
              className="primary-button login-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}
