import { ALL_ROLES } from '../constants/roles.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(rawName, label = 'Name') {
  if (typeof rawName !== 'string') {
    return `${label} is required.`;
  }
  const value = rawName.trim();
  if (value.length < 20 || value.length > 60) {
    return `${label} must be between 20 and 60 characters (currently ${value.length}).`;
  }
  return null;
}

export function validateAddress(rawAddress) {
  if (typeof rawAddress !== 'string') {
    return 'Address is required.';
  }
  const value = rawAddress.trim();
  if (value.length === 0) {
    return 'Address is required.';
  }
  if (value.length > 400) {
    return `Address must not exceed 400 characters (currently ${value.length}).`;
  }
  return null;
}

export function validateEmail(rawEmail) {
  if (typeof rawEmail !== 'string') {
    return 'Email is required.';
  }
  const value = rawEmail.trim();
  if (!value || value.length > 255 || !EMAIL_REGEX.test(value)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(rawPassword, fieldLabel = 'Password') {
  if (typeof rawPassword !== 'string' || rawPassword.length === 0) {
    return `${fieldLabel} is required.`;
  }
  if (rawPassword.length < 8 || rawPassword.length > 16) {
    return `${fieldLabel} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(rawPassword)) {
    return `${fieldLabel} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(rawPassword)) {
    return `${fieldLabel} must include at least one special character.`;
  }
  return null;
}

export function validateRating(rawRating) {
  const num = Number(rawRating);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be a whole number between 1 and 5.';
  }
  return null;
}

export function validateSignupPayload(body = {}) {
  const errors = [];
  const nameErr = validateName(body.name);
  if (nameErr) errors.push({ field: 'name', message: nameErr });

  const emailErr = validateEmail(body.email);
  if (emailErr) errors.push({ field: 'email', message: emailErr });

  const addressErr = validateAddress(body.address);
  if (addressErr) errors.push({ field: 'address', message: addressErr });

  const passwordErr = validatePassword(body.password);
  if (passwordErr) errors.push({ field: 'password', message: passwordErr });

  return errors;
}

export function validateLoginPayload(body = {}) {
  const errors = [];
  const emailErr = validateEmail(body.email);
  if (emailErr) errors.push({ field: 'email', message: emailErr });

  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }
  return errors;
}

export function validateUpdatePasswordPayload(body = {}) {
  const errors = [];
  if (typeof body.currentPassword !== 'string' || body.currentPassword.length === 0) {
    errors.push({ field: 'currentPassword', message: 'Current password is required.' });
  }
  const newPasswordErr = validatePassword(body.newPassword, 'New password');
  if (newPasswordErr) {
    errors.push({ field: 'newPassword', message: newPasswordErr });
  }
  if (
    typeof body.currentPassword === 'string' &&
    typeof body.newPassword === 'string' &&
    body.currentPassword.length > 0 &&
    body.currentPassword === body.newPassword
  ) {
    errors.push({
      field: 'newPassword',
      message: 'New password must be different from your current password.',
    });
  }
  return errors;
}

export function validateAdminCreateUserPayload(body = {}) {
  const errors = validateSignupPayload(body);
  if (body.role !== undefined && !ALL_ROLES.includes(body.role)) {
    errors.push({
      field: 'role',
      message: `Role must be one of: ${ALL_ROLES.join(', ')}.`,
    });
  }
  return errors;
}

export function validateAdminCreateStorePayload(body = {}) {
  const errors = [];
  const nameErr = validateName(body.name, 'Store name');
  if (nameErr) errors.push({ field: 'name', message: nameErr });

  const emailErr = validateEmail(body.email);
  if (emailErr) errors.push({ field: 'email', message: emailErr });

  const addressErr = validateAddress(body.address);
  if (addressErr) errors.push({ field: 'address', message: addressErr });

  if (body.ownerId !== undefined && body.ownerId !== null && body.ownerId !== '') {
    const parsedOwnerId = Number(body.ownerId);
    if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
      errors.push({ field: 'ownerId', message: 'Owner ID must be a valid positive integer.' });
    }
  }

  if (body.createOwnerAccount) {
    const passwordErr = validatePassword(body.ownerPassword, 'Owner password');
    if (passwordErr) errors.push({ field: 'ownerPassword', message: passwordErr });
  }

  return errors;
}
