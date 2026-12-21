import { useState, type FormEvent } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useAuth } from "../AuthContext";
import BrandLogo from "../../../components/BrandLogo";

type LoginType = "student" | "lecturer" | "super-admin";

const loginTypes: { value: LoginType; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "lecturer", label: "Lecturer / Staff" },
  { value: "super-admin", label: "Super Admin" },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const { loginType: routeLoginType } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [matricule, setMatricule] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  if (
    routeLoginType &&
    !loginTypes.some(({ value }) => value === routeLoginType)
  ) {
    return <Navigate to="/login" replace />;
  }

  const loginType = routeLoginType as LoginType | undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (loginType === "student") {
        await login({ accountType: "student", matricule: matricule.trim(), phone: phone.trim() });
      } else if (loginType === "lecturer") {
        await login({ accountType: "lecturer", email: email.trim(), phone: phone.trim() });
      } else if (loginType === "super-admin") {
        await login({ accountType: "super-admin", email: email.trim(), password });
      }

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
          "Unable to sign in. Please check your details and try again.",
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
            <span>{loginType ? loginTypes.find((type) => type.value === loginType)?.label : "SHIBUST Portal"}</span>
            <span>Profiles · Results · Academic Records</span>
          </div>
        </aside>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-brand">
            <div>
              <h1 id="login-title">
                {loginType ? "Welcome back" : "Choose your sign-in"}
              </h1>
              <span>
                {loginType
                  ? `Sign in to your SHIBUST ${loginTypes.find((type) => type.value === loginType)?.label} account`
                  : "Select your account type to continue"}
              </span>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          {loginType ? (
            <form className="login-form" onSubmit={handleSubmit}>
              {loginType === "student" && (
                <>
                  <div className="form-field">
                    <label htmlFor="matricule">Matricule</label>
                    <input
                      id="matricule"
                      type="text"
                      value={matricule}
                      onChange={(event) => setMatricule(event.target.value)}
                      autoComplete="username"
                      placeholder="Enter your matricule"
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="phone">Phone number</label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      autoComplete="tel"
                      placeholder="Enter your registered phone number"
                      required
                    />
                  </div>
                </>
              )}

              {loginType === "lecturer" && (
                <>
                  <div className="form-field">
                    <label htmlFor="email">Email address</label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      placeholder="Enter your registered email"
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="phone">Phone number</label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      autoComplete="tel"
                      placeholder="Enter your registered phone number"
                      required
                    />
                  </div>
                </>
              )}

              {loginType === "super-admin" && (
                <>
                  <div className="form-field">
                    <label htmlFor="email">Email address</label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      placeholder="Enter your Super Admin email"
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
                </>
              )}

              <button
                className="primary-button login-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
              <Link className="activation-text-link" to="/login">
                Choose a different account type
              </Link>
            </form>
          ) : (
            <nav className="login-form" aria-label="Choose account type">
              {loginTypes.map(({ value, label }) => (
                <Link
                  className="primary-button login-submit"
                  key={value}
                  to={`/login/${value}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </section>
    </main>
  );
}
