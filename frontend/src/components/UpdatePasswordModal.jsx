import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { PASSWORD_PATTERN, validatePassword } from '../utils/validation.js';
import { FormField } from './FormField.jsx';
import { ModalDialog } from './ModalDialog.jsx';
import { PasswordInput } from './PasswordInput.jsx';

export function UpdatePasswordModal({ open, onClose }) {
  const { updatePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFieldErrors({});
    setServerError('');
    setSuccessMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    const errors = {};
    if (!currentPassword) errors.currentPassword = 'Current password is required.';
    const newPwdErr = validatePassword(newPassword, 'New password');
    if (newPwdErr) errors.newPassword = newPwdErr;
    else if (newPassword === currentPassword) {
      errors.newPassword = 'New password must differ from your current password.';
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await updatePassword({ currentPassword, newPassword });
      setSuccessMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setServerError(err.message || 'Failed to update password.');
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
    <ModalDialog open={open} title="Update Password" onClose={resetAndClose}>
      {serverError && (
        <div role="alert" className="alert alert--error">
          {serverError}
        </div>
      )}
      {successMsg && (
        <div role="status" className="alert alert--success">
          {successMsg}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Current Password"
          required
          error={fieldErrors.currentPassword}
          onBlurValidate={(val) => {
            const msg = val ? '' : 'Current password is required.';
            setFieldErrors((prev) => ({ ...prev, currentPassword: msg }));
            return msg;
          }}
        >
          {({ id, onBlurNotify, ...aria }) => (
            <PasswordInput
              id={id}
              name="currentPassword"
              value={currentPassword}
              autoComplete="current-password"
              required
              autoFocus
              ariaDescribedBy={aria['aria-describedby']}
              ariaInvalid={aria['aria-invalid']}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (fieldErrors.currentPassword) {
                  setFieldErrors((prev) => ({ ...prev, currentPassword: '' }));
                }
              }}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="New Password"
          hint="8–16 characters, at least 1 uppercase letter and 1 special character."
          required
          error={fieldErrors.newPassword}
          onBlurValidate={(val) => {
            const msg = validatePassword(val, 'New password');
            setFieldErrors((prev) => ({ ...prev, newPassword: msg }));
            return msg;
          }}
        >
          {({ id, onBlurNotify, ...aria }) => (
            <PasswordInput
              id={id}
              name="newPassword"
              value={newPassword}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={16}
              pattern={PASSWORD_PATTERN}
              ariaDescribedBy={aria['aria-describedby']}
              ariaInvalid={aria['aria-invalid']}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: '' }));
                }
              }}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Confirm New Password"
          required
          error={fieldErrors.confirmPassword}
          onBlurValidate={(val) => {
            const msg = val !== newPassword ? 'Passwords do not match.' : '';
            setFieldErrors((prev) => ({ ...prev, confirmPassword: msg }));
            return msg;
          }}
        >
          {({ id, onBlurNotify, ...aria }) => (
            <PasswordInput
              id={id}
              name="confirmPassword"
              value={confirmPassword}
              autoComplete="new-password"
              required
              ariaDescribedBy={aria['aria-describedby']}
              ariaInvalid={aria['aria-invalid']}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <div className="dialog-footer">
          <button type="button" className="btn btn--secondary" onClick={resetAndClose}>
            Close
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Update Password'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
