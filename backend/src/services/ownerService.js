import { getPool } from '../config/db.js';
import { resolveSort } from '../utils/queryHelpers.js';

const OWNER_RATINGS_SORT_COLUMNS = {
  userName: 'u.name',
  userEmail: 'u.email',
  userAddress: 'u.address',
  storeName: 's.name',
  rating: 'r.rating',
  updatedAt: 'r.updated_at',
};

export async function getOwnerDashboard({ ownerId, sortBy, sortOrder }) {
  const pool = getPool();

  const [storeRows] = await pool.query(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       ROUND(AVG(r.rating), 2) AS averageRating,
       COUNT(r.id) AS totalRatings
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = ?
     GROUP BY s.id, s.name, s.email, s.address
     ORDER BY s.name ASC`,
    [ownerId]
  );

  if (storeRows.length === 0) {
    return {
      stores: [],
      averageRating: null,
      totalRatings: 0,
      ratings: [],
    };
  }

  const [[overall]] = await pool.query(
    `SELECT
       ROUND(AVG(r.rating), 2) AS averageRating,
       COUNT(r.id) AS totalRatings
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = ?`,
    [ownerId]
  );

  const orderClause = resolveSort(sortBy, sortOrder, OWNER_RATINGS_SORT_COLUMNS, 'updatedAt');

  const [ratingRows] = await pool.query(
    `SELECT
       r.id,
       r.rating,
       r.created_at AS submittedAt,
       r.updated_at AS updatedAt,
       s.id AS storeId,
       s.name AS storeName,
       u.id AS userId,
       u.name AS userName,
       u.email AS userEmail,
       u.address AS userAddress
     FROM ratings r
     INNER JOIN stores s ON s.id = r.store_id
     INNER JOIN users u ON u.id = r.user_id
     WHERE s.owner_id = ?
     ORDER BY ${orderClause}, r.id DESC`,
    [ownerId]
  );

  return {
    stores: storeRows.map((s) => ({
      id: Number(s.id),
      name: s.name,
      email: s.email,
      address: s.address,
      averageRating: s.averageRating !== null ? Number(s.averageRating) : null,
      totalRatings: Number(s.totalRatings),
    })),
    averageRating: overall?.averageRating !== null ? Number(overall.averageRating) : null,
    totalRatings: Number(overall?.totalRatings || 0),
    ratings: ratingRows.map((r) => ({
      id: Number(r.id),
      rating: Number(r.rating),
      submittedAt: r.submittedAt,
      updatedAt: r.updatedAt,
      storeId: Number(r.storeId),
      storeName: r.storeName,
      userId: Number(r.userId),
      userName: r.userName,
      userEmail: r.userEmail,
      userAddress: r.userAddress,
    })),
  };
}
