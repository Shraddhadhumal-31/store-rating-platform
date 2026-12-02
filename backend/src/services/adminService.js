import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { ALL_ROLES, ROLES } from '../constants/roles.js';
import { AppError } from '../middleware/errorHandler.js';
import { escapeLike, resolveSort } from '../utils/queryHelpers.js';

const SALT_ROUNDS = 10;

const USER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  createdAt: 'u.created_at',
};

const STORE_SORT_COLUMNS = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  rating: 'rating',
  createdAt: 's.created_at',
};

export async function getDashboardStats() {
  const pool = getPool();
  const [[userCount]] = await pool.query('SELECT COUNT(*) AS count FROM users');
  const [[storeCount]] = await pool.query('SELECT COUNT(*) AS count FROM stores');
  const [[ratingCount]] = await pool.query('SELECT COUNT(*) AS count FROM ratings');

  return {
    totalUsers: Number(userCount.count),
    totalStores: Number(storeCount.count),
    totalRatings: Number(ratingCount.count),
  };
}

export async function listUsers({ name, email, address, role, sortBy, sortOrder }) {
  const pool = getPool();
  const conditions = [];
  const params = [];

  if (name && name.trim()) {
    conditions.push('u.name LIKE ?');
    params.push(`%${escapeLike(name.trim())}%`);
  }
  if (email && email.trim()) {
    conditions.push('u.email LIKE ?');
    params.push(`%${escapeLike(email.trim())}%`);
  }
  if (address && address.trim()) {
    conditions.push('u.address LIKE ?');
    params.push(`%${escapeLike(address.trim())}%`);
  }
  if (role && role.trim() && role.trim().toUpperCase() !== 'ALL') {
    const requestedRoles = role
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter((r) => ALL_ROLES.includes(r));

    if (requestedRoles.length > 0) {
      const placeholders = requestedRoles.map(() => '?').join(', ');
      conditions.push(`u.role IN (${placeholders})`);
      params.push(...requestedRoles);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderClause = resolveSort(sortBy, sortOrder, USER_SORT_COLUMNS, 'name');

  const sql = `
    SELECT
      u.id,
      u.name,
      u.email,
      u.address,
      u.role,
      u.created_at,
      ROUND(AVG(r.rating), 2) AS storeRating,
      COUNT(r.id) AS storeRatingCount
    FROM users u
    LEFT JOIN stores s ON s.owner_id = u.id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at
    ORDER BY ${orderClause}, u.id ASC
  `;

  const [rows] = await pool.query(sql, params);

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
    rating:
      row.role === ROLES.STORE_OWNER && row.storeRating !== null
        ? Number(row.storeRating)
        : null,
    ratingCount: row.role === ROLES.STORE_OWNER ? Number(row.storeRatingCount) : 0,
  }));
}

export async function getUserById(userId) {
  const pool = getPool();
  const [userRows] = await pool.query(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ?',
    [userId]
  );

  if (userRows.length === 0) {
    throw new AppError(404, 'User not found.');
  }

  const row = userRows[0];
  const user = {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
    rating: null,
    ratingCount: 0,
    stores: [],
  };

  if (row.role === ROLES.STORE_OWNER) {
    const [storeRows] = await pool.query(
      `SELECT
         s.id,
         s.name,
         s.email,
         s.address,
         ROUND(AVG(r.rating), 2) AS avgRating,
         COUNT(r.id) AS ratingCount
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = ?
       GROUP BY s.id, s.name, s.email, s.address
       ORDER BY s.name ASC`,
      [userId]
    );

    user.stores = storeRows.map((s) => ({
      id: Number(s.id),
      name: s.name,
      email: s.email,
      address: s.address,
      rating: s.avgRating !== null ? Number(s.avgRating) : null,
      ratingCount: Number(s.ratingCount),
    }));

    const [[overall]] = await pool.query(
      `SELECT
         ROUND(AVG(r.rating), 2) AS avgRating,
         COUNT(r.id) AS ratingCount
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = ?`,
      [userId]
    );

    user.rating = overall?.avgRating !== null ? Number(overall.avgRating) : null;
    user.ratingCount = Number(overall?.ratingCount || 0);
  }

  return user;
}

export async function createUser({ name, email, password, address, role = ROLES.USER }) {
  const pool = getPool();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const normalizedAddress = address.trim();

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    throw new AppError(409, 'A user with this email already exists.', [
      { field: 'email', message: 'A user with this email already exists.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES (?, ?, ?, ?, ?)`,
    [normalizedName, normalizedEmail, passwordHash, normalizedAddress, role]
  );

  return getUserById(result.insertId);
}

export async function listStores({ name, email, address, sortBy, sortOrder }) {
  const pool = getPool();
  const conditions = [];
  const params = [];

  if (name && name.trim()) {
    conditions.push('s.name LIKE ?');
    params.push(`%${escapeLike(name.trim())}%`);
  }
  if (email && email.trim()) {
    conditions.push('s.email LIKE ?');
    params.push(`%${escapeLike(email.trim())}%`);
  }
  if (address && address.trim()) {
    conditions.push('s.address LIKE ?');
    params.push(`%${escapeLike(address.trim())}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderClause = resolveSort(sortBy, sortOrder, STORE_SORT_COLUMNS, 'name');

  const sql = `
    SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      s.owner_id AS ownerId,
      u.name AS ownerName,
      s.created_at AS createdAt,
      ROUND(AVG(r.rating), 2) AS rating,
      COUNT(r.id) AS ratingCount
    FROM stores s
    LEFT JOIN users u ON u.id = s.owner_id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, u.name, s.created_at
    ORDER BY ${orderClause}, s.id ASC
  `;

  const [rows] = await pool.query(sql, params);

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    ownerId: row.ownerId ? Number(row.ownerId) : null,
    ownerName: row.ownerName || null,
    rating: row.rating !== null ? Number(row.rating) : null,
    ratingCount: Number(row.ratingCount),
    createdAt: row.createdAt,
  }));
}

export async function createStore({
  name,
  email,
  address,
  ownerId = null,
  createOwnerAccount = false,
  ownerPassword = null,
}) {
  const pool = getPool();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const normalizedAddress = address.trim();

  const [existingStore] = await pool.query('SELECT id FROM stores WHERE email = ?', [
    normalizedEmail,
  ]);
  if (existingStore.length > 0) {
    throw new AppError(409, 'A store with this email already exists.', [
      { field: 'email', message: 'A store with this email already exists.' },
    ]);
  }

  let resolvedOwnerId = ownerId ? Number(ownerId) : null;

  if (createOwnerAccount) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existingUser] = await connection.query('SELECT id FROM users WHERE email = ?', [
        normalizedEmail,
      ]);
      if (existingUser.length > 0) {
        throw new AppError(
          409,
          'A user account with this email already exists. Select that owner instead.',
          [{ field: 'email', message: 'A user account with this email already exists.' }]
        );
      }

      const passwordHash = await bcrypt.hash(ownerPassword, SALT_ROUNDS);
      const [userRes] = await connection.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES (?, ?, ?, ?, ?)`,
        [normalizedName, normalizedEmail, passwordHash, normalizedAddress, ROLES.STORE_OWNER]
      );
      resolvedOwnerId = userRes.insertId;

      const [storeRes] = await connection.query(
        `INSERT INTO stores (name, email, address, owner_id)
         VALUES (?, ?, ?, ?)`,
        [normalizedName, normalizedEmail, normalizedAddress, resolvedOwnerId]
      );

      await connection.commit();

      return {
        id: Number(storeRes.insertId),
        name: normalizedName,
        email: normalizedEmail,
        address: normalizedAddress,
        ownerId: Number(resolvedOwnerId),
        ownerName: normalizedName,
        rating: null,
        ratingCount: 0,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  if (resolvedOwnerId !== null) {
    const [ownerRows] = await pool.query('SELECT id, name, role FROM users WHERE id = ?', [
      resolvedOwnerId,
    ]);
    if (ownerRows.length === 0) {
      throw new AppError(404, 'Selected store owner does not exist.', [
        { field: 'ownerId', message: 'Selected store owner does not exist.' },
      ]);
    }
    if (ownerRows[0].role !== ROLES.STORE_OWNER) {
      throw new AppError(400, 'Assigned user must have the Store Owner role.', [
        { field: 'ownerId', message: 'Assigned user must have the Store Owner role.' },
      ]);
    }
  }

  const [storeRes] = await pool.query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES (?, ?, ?, ?)`,
    [normalizedName, normalizedEmail, normalizedAddress, resolvedOwnerId]
  );

  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.email, s.address, s.owner_id AS ownerId, u.name AS ownerName, s.created_at AS createdAt
     FROM stores s
     LEFT JOIN users u ON u.id = s.owner_id
     WHERE s.id = ?`,
    [storeRes.insertId]
  );

  const created = rows[0];
  return {
    id: Number(created.id),
    name: created.name,
    email: created.email,
    address: created.address,
    ownerId: created.ownerId ? Number(created.ownerId) : null,
    ownerName: created.ownerName || null,
    rating: null,
    ratingCount: 0,
    createdAt: created.createdAt,
  };
}
