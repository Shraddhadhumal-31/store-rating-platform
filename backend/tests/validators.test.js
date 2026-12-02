import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateName,
  validateAddress,
  validateEmail,
  validatePassword,
  validateRating,
  validateSignupPayload,
  validateUpdatePasswordPayload,
  validateAdminCreateUserPayload,
  validateAdminCreateStorePayload,
} from '../src/validators/schemas.js';
import { ROLES } from '../src/constants/roles.js';

test('validateName enforces min 20 and max 60 characters', () => {
  assert.ok(validateName('Too Short Name'));
  assert.ok(validateName('A'.repeat(19)));
  assert.equal(validateName('A'.repeat(20)), null);
  assert.equal(validateName('A'.repeat(60)), null);
  assert.ok(validateName('A'.repeat(61)));
});

test('validateAddress enforces required and max 400 characters', () => {
  assert.ok(validateAddress(''));
  assert.ok(validateAddress('   '));
  assert.equal(validateAddress('123 Market Street, New York, NY'), null);
  assert.equal(validateAddress('B'.repeat(400)), null);
  assert.ok(validateAddress('B'.repeat(401)));
});

test('validateEmail enforces standard email format', () => {
  assert.ok(validateEmail(''));
  assert.ok(validateEmail('invalid-email'));
  assert.ok(validateEmail('user@domain'));
  assert.equal(validateEmail('user@example.com'), null);
});

test('validatePassword enforces 8-16 chars, 1 uppercase, and 1 special char', () => {
  assert.ok(validatePassword('Ab1!')); // too short
  assert.ok(validatePassword('Abcdefgh1!1234567')); // 17 chars, too long
  assert.ok(validatePassword('lowercase@123')); // no uppercase
  assert.ok(validatePassword('Uppercase123')); // no special character
  assert.equal(validatePassword('Password@1'), null);
  assert.equal(validatePassword('Strong#Pass99'), null);
});

test('validateRating enforces integer between 1 and 5', () => {
  assert.ok(validateRating(0));
  assert.ok(validateRating(6));
  assert.ok(validateRating(3.5));
  assert.ok(validateRating('abc'));
  for (let i = 1; i <= 5; i += 1) {
    assert.equal(validateRating(i), null);
  }
});

test('validateSignupPayload collects all invalid fields', () => {
  const errors = validateSignupPayload({
    name: 'Short',
    email: 'bad',
    address: '',
    password: 'weak',
  });
  assert.equal(errors.length, 4);
});

test('validateUpdatePasswordPayload checks new password complexity and difference', () => {
  const sameErrors = validateUpdatePasswordPayload({
    currentPassword: 'Password@1',
    newPassword: 'Password@1',
  });
  assert.equal(sameErrors.length, 1);

  const validErrors = validateUpdatePasswordPayload({
    currentPassword: 'Password@1',
    newPassword: 'Password@2',
  });
  assert.equal(validErrors.length, 0);
});

test('validateAdminCreateUserPayload validates role enum', () => {
  const errors = validateAdminCreateUserPayload({
    name: 'Valid Full Name Twenty Chars',
    email: 'valid.user@example.com',
    address: '100 Main Road',
    password: 'Password@1',
    role: 'SUPER_GOD',
  });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].field, 'role');

  const ok = validateAdminCreateUserPayload({
    name: 'Valid Full Name Twenty Chars',
    email: 'valid.user@example.com',
    address: '100 Main Road',
    password: 'Password@1',
    role: ROLES.ADMIN,
  });
  assert.equal(ok.length, 0);
});

test('validateAdminCreateStorePayload validates ownerPassword when createOwnerAccount is true', () => {
  const errors = validateAdminCreateStorePayload({
    name: 'Valid Store Name Twenty Chars',
    email: 'store@example.com',
    address: '500 Commerce St',
    createOwnerAccount: true,
    ownerPassword: 'weak',
  });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].field, 'ownerPassword');
});
