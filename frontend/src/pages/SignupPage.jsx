import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';
import {
  PASSWORD_PATTERN,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation.js';

export function SignupPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Register | StorePulse';
  }, []);

  useEffect(() => {
    if (user) {
      navigate(getHomePathForRole(user.role), { replace: true });
    }
  }, [user, navigate]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {};
    const nameErr = validateName(form.name);
    if (nameErr) errors.name = nameErr;
    const emailErr = validateEmail(form.email);
    if (emailErr) errors.email = emailErr;
    const addrErr = validateAddress(form.address);
    if (addrErr) errors.address = addrErr;
    const pwdErr = validatePassword(form.password);
    if (pwdErr) errors.password = pwdErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await signup(form);
      navigate(getHomePathForRole(created.role), { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please review your details.');
      if (Array.isArray(err.errors)) {
        const mapped = {};
        for (const item of err.errors) mapped[item.field] = item.message;
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="auth-wrapper">
      <section className="auth-card" aria-labelledby="signup-heading">
        <div className="auth-brand">
          <span className="logo-mark" aria-hidden="true">
            S
          </span>
          <span>StorePulse</span>
        </div>

        <h1 id="signup-heading" className="auth-title">
          Create your account
        </h1>
        <p className="auth-subtitle">
          Sign up as a Normal User to browse registered stores and submit ratings.
        </p>

        {serverError && (
          <div role="alert" className="alert alert--error">
            {serverError}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Full Name"
            hint={`Minimum 20 and maximum 60 characters (${form.name.trim().length}/60).`}
            required
            error={fieldErrors.name}
            onBlurValidate={(val) => {
              const msg = validateName(val);
              setFieldErrors((prev) => ({ ...prev, name: msg }));
              return msg;
            }}
          >
            {({ id, classNameFallback, onBlurNotify, ...aria }) => (
              <input
                id={id}
                name="name"
                type="text"
                className={`field-input ${classNameFallback}`}
                value={form.name}
                autoComplete="name"
                minLength={20}
                maxLength={60}
                required
                aria-describedby={aria['aria-describedby']}
                aria-invalid={aria['aria-invalid']}
                onChange={(e) => setField('name', e.target.value)}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <FormField
            label="Email Address"
            hint="Format: name@example.com"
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
                value={form.email}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-describedby={aria['aria-describedby']}
                aria-invalid={aria['aria-invalid']}
                onChange={(e) => setField('email', e.target.value)}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <FormField
            label="Address"
            hint={`Maximum 400 characters (${form.address.trim().length}/400).`}
            required
            error={fieldErrors.address}
            onBlurValidate={(val) => {
              const msg = validateAddress(val);
              setFieldErrors((prev) => ({ ...prev, address: msg }));
              return msg;
            }}
          >
            {({ id, classNameFallback, onBlurNotify, ...aria }) => (
              <textarea
                id={id}
                name="address"
                className={`field-textarea ${classNameFallback}`}
                value={form.address}
                autoComplete="street-address"
                maxLength={400}
                required
                aria-describedby={aria['aria-describedby']}
                aria-invalid={aria['aria-invalid']}
                onChange={(e) => setField('address', e.target.value)}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <FormField
            label="Password"
            hint="8–16 characters, including at least 1 uppercase letter and 1 special character."
            required
            error={fieldErrors.password}
            onBlurValidate={(val) => {
              const msg = validatePassword(val);
              setFieldErrors((prev) => ({ ...prev, password: msg }));
              return msg;
            }}
          >
            {({ id, onBlurNotify, ...aria }) => (
              <PasswordInput
                id={id}
                name="password"
                value={form.password}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={16}
                pattern={PASSWORD_PATTERN}
                ariaDescribedBy={aria['aria-describedby']}
                ariaInvalid={aria['aria-invalid']}
                onChange={(e) => setField('password', e.target.value)}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>

          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
