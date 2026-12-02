export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PASSWORD_PATTERN = '(?=.*[A-Z])(?=.*[^A-Za-z0-9\\s]).{8,16}';

export function validateName(rawName, label = 'Name') {
  const value = String(rawName || '').trim();
  if (!value) return `${label} is required.`;
  if (value.length < 20 || value.length > 60) {
    return `${label} must be between 20 and 60 characters (currently ${value.length}).`;
  }
  return '';
}

export function validateEmail(rawEmail) {
  const value = String(rawEmail || '').trim();
  if (!value) return 'Email address is required.';
  if (value.length > 255 || !EMAIL_REGEX.test(value)) {
    return 'Enter an email address in the format name@example.com.';
  }
  return '';
}

export function validateAddress(rawAddress) {
  const value = String(rawAddress || '').trim();
  if (!value) return 'Address is required.';
  if (value.length > 400) {
    return `Address must not exceed 400 characters (currently ${value.length}).`;
  }
  return '';
}

export function validatePassword(rawPassword, label = 'Password') {
  const value = String(rawPassword || '');
  if (!value) return `${label} is required.`;
  if (value.length < 8 || value.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!/[A-Z]/.test(value)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!/[^A-Za-z0-9\s]/.test(value)) {
    return `${label} must include at least one special character.`;
  }
  return '';
}

let liveAnnouncerEl = null;
let announceTimer = null;

/**
 * Single centralized polite live region to announce field errors after blur/change.
 */
export function announceFieldError(message) {
  if (typeof document === 'undefined') return;
  if (!liveAnnouncerEl) {
    liveAnnouncerEl = document.createElement('div');
    liveAnnouncerEl.setAttribute('aria-live', 'polite');
    liveAnnouncerEl.className = 'visually-hidden';
    document.body.append(liveAnnouncerEl);
  }
  clearTimeout(announceTimer);
  liveAnnouncerEl.textContent = '';
  if (message) {
    announceTimer = setTimeout(() => {
      liveAnnouncerEl.textContent = message;
    }, 350);
  }
}
