import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validation.js';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign In | StorePulse';
  }, []);

  useEffect(() => {
    if (user) {
      navigate(getHomePathForRole(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    if (!password) errors.password = 'Password is required.';

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email, password });
      navigate(getHomePathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
    setFieldErrors({});
    setServerError('');
  };

  return (
    <main id="main-content" className="auth-wrapper">
      <section className="auth-card" aria-labelledby="login-heading">
        <div className="auth-brand">
          <span className="logo-mark" aria-hidden="true">
            S
          </span>
          <span>StorePulse</span>
        </div>

        <h1 id="login-heading" className="auth-title">
          Sign in to your account
        </h1>
        <p className="auth-subtitle">
          Single sign-in for System Administrators, Normal Users, and Store Owners.
        </p>

        {serverError && (
          <div role="alert" className="alert alert--error">
            {serverError}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Email Address"
            hint="Enter the email registered with your account."
            required
            error={fieldErrors.email}
            onBlurValidate={(val) => {
              const msg = validateEmail(val);
              setFieldErrors((prev) => ({ ...prev, email: msg }));
              return msg;
            }}
          >
            {({ id, classNameFallback, onBlurNotify, ...aria }) => (
              <input
                id={id}
                name="email"
                type="email"
                className={`field-input ${classNameFallback}`}
                value={email}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-describedby={aria['aria-describedby']}
                aria-invalid={aria['aria-invalid']}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <FormField
            label="Password"
            required
            error={fieldErrors.password}
            onBlurValidate={(val) => {
              const msg = val ? '' : 'Password is required.';
              setFieldErrors((prev) => ({ ...prev, password: msg }));
              return msg;
            }}
          >
            {({ id, onBlurNotify, ...aria }) => (
              <PasswordInput
                id={id}
                name="password"
                value={password}
                autoComplete="current-password"
                required
                ariaDescribedBy={aria['aria-describedby']}
                ariaInvalid={aria['aria-invalid']}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-box-title">Quick Demo Accounts (Seeded)</div>
          <div>Password: <code>Password@123</code></div>
          <div className="demo-btn-row">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => fillDemo('admin@storerating.local')}
            >
              Admin
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => fillDemo('jonathan.anderson@storerating.local')}
            >
              Normal User
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => fillDemo('owner.greenfield@storerating.local')}
            >
              Store Owner
            </button>
          </div>
        </div>

        <p className="auth-footer">
          New to StorePulse? <Link to="/signup">Create a Normal User account</Link>
        </p>
      </section>
    </main>
  );
}
