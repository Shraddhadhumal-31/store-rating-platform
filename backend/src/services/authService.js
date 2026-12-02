import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { AppError } from '../middleware/errorHandler.js';

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function serializeUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function signupNormalUser({ name, email, address, password }) {
  const pool = getPool();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const normalizedAddress = address.trim();

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    throw new AppError(409, 'An account with this email already exists.', [
      { field: 'email', message: 'An account with this email already exists.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES (?, ?, ?, ?, ?)`,
    [normalizedName, normalizedEmail, passwordHash, normalizedAddress, ROLES.USER]
  );

  const [rows] = await pool.query(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ?',
    [result.insertId]
  );

  const user = serializeUser(rows[0]);
  const token = signToken(user);
  return { token, user };
}

export async function loginUser({ email, password }) {
  const pool = getPool();
  const normalizedEmail = email.trim().toLowerCase();

  const [rows] = await pool.query(
    'SELECT id, name, email, password_hash, address, role, created_at FROM users WHERE email = ?',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const row = rows[0];
  const passwordValid = await bcrypt.compare(password, row.password_hash);
  if (!passwordValid) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const user = serializeUser(row);
  const token = signToken(user);
  return { token, user };
}

export async function updateUserPassword({ userId, currentPassword, newPassword }) {
  const pool = getPool();

  const [rows] = await pool.query(
    'SELECT id, password_hash FROM users WHERE id = ?',
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'User not found.');
  }

  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!matches) {
    throw new AppError(400, 'Current password is incorrect.', [
      { field: 'currentPassword', message: 'Current password is incorrect.' },
    ]);
  }

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);

  return { message: 'Password updated successfully.' };
}
