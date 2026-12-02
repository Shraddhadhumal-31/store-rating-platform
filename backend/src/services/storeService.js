import { getPool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { escapeLike, resolveSort } from '../utils/queryHelpers.js';

const USER_STORE_SORT_COLUMNS = {
  name: 's.name',
  address: 's.address',
  overallRating: 'overallRating',
  userRating: 'userRating',
};

export async function listStoresForUser({ userId, search, name, address, sortBy, sortOrder }) {
  const pool = getPool();
  const conditions = [];
  const params = [userId];

  if (search && search.trim()) {
    const escaped = `%${escapeLike(search.trim())}%`;
    conditions.push('(s.name LIKE ? OR s.address LIKE ?)');
    params.push(escaped, escaped);
  }
  if (name && name.trim()) {
    conditions.push('s.name LIKE ?');
    params.push(`%${escapeLike(name.trim())}%`);
  }
  if (address && address.trim()) {
    conditions.push('s.address LIKE ?');
    params.push(`%${escapeLike(address.trim())}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderClause = resolveSort(sortBy, sortOrder, USER_STORE_SORT_COLUMNS, 'name');

  const sql = `
    SELECT
      s.id,
      s.name,
      s.address,
      s.email,
      ROUND(AVG(r_all.rating), 2) AS overallRating,
      COUNT(r_all.id) AS ratingCount,
      MAX(r_user.rating) AS userRating
    FROM stores s
    LEFT JOIN ratings r_all ON r_all.store_id = s.id
    LEFT JOIN ratings r_user ON r_user.store_id = s.id AND r_user.user_id = ?
    ${whereClause}
    GROUP BY s.id, s.name, s.address, s.email
    ORDER BY ${orderClause}, s.id ASC
  `;

  const [rows] = await pool.query(sql, params);

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    address: row.address,
    email: row.email,
    overallRating: row.overallRating !== null ? Number(row.overallRating) : null,
    ratingCount: Number(row.ratingCount),
    userRating: row.userRating !== null ? Number(row.userRating) : null,
  }));
}

export async function submitOrUpdateRating({ userId, storeId, rating, requireExisting = false }) {
  const pool = getPool();

  const [storeRows] = await pool.query('SELECT id, name FROM stores WHERE id = ?', [storeId]);
  if (storeRows.length === 0) {
    throw new AppError(404, 'Store not found.');
  }

  const [existingRows] = await pool.query(
    'SELECT id FROM ratings WHERE user_id = ? AND store_id = ?',
    [userId, storeId]
  );

  const isUpdate = existingRows.length > 0;
  if (requireExisting && !isUpdate) {
    throw new AppError(404, 'You have not submitted a rating for this store yet.');
  }

  await pool.query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
    [userId, storeId, rating]
  );

  const [[summary]] = await pool.query(
    `SELECT
       ROUND(AVG(rating), 2) AS overallRating,
       COUNT(id) AS ratingCount
     FROM ratings
     WHERE store_id = ?`,
    [storeId]
  );

  return {
    storeId: Number(storeId),
    userRating: Number(rating),
    overallRating: summary?.overallRating !== null ? Number(summary.overallRating) : null,
    ratingCount: Number(summary?.ratingCount || 0),
    isUpdate,
  };
}
