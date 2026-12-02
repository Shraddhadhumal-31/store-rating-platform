import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { setPool } from '../src/config/db.js';
import { ROLES } from '../src/constants/roles.js';

/**
 * Lightweight stateful in-memory MySQL pool mock supporting the exact queries
 * executed by authService, adminService, storeService, ownerService, and auth middleware.
 */
function createInMemoryPool() {
  const state = {
    users: [],
    stores: [],
    ratings: [],
    nextUserId: 1,
    nextStoreId: 1,
    nextRatingId: 1,
  };

  const passwordHash = bcrypt.hashSync('Password@123', 4);
  state.users.push(
    {
      id: state.nextUserId++,
      name: 'System Platform Administrator',
      email: 'admin@storerating.local',
      password_hash: passwordHash,
      address: '100 Admin Plaza',
      role: ROLES.ADMIN,
      created_at: new Date(),
    },
    {
      id: state.nextUserId++,
      name: 'Alexander Hamilton Store Owner',
      email: 'owner@storerating.local',
      password_hash: passwordHash,
      address: '200 Owner Avenue',
      role: ROLES.STORE_OWNER,
      created_at: new Date(),
    }
  );
  state.stores.push({
    id: state.nextStoreId++,
    name: 'Greenfield Organic Grocery Market',
    email: 'store@storerating.local',
    address: '200 Owner Avenue, Brooklyn',
    owner_id: 2,
    created_at: new Date(),
  });

  const likeToRegex = (pattern) => {
    const clean = pattern.replace(/^%|%$/g, '').replace(/\\([%_\\])/g, '$1');
    return new RegExp(clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  };

  const query = async (sql, params = []) => {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    if (normalized === 'SELECT COUNT(*) AS count FROM users') {
      return [[{ count: state.users.length }]];
    }
    if (normalized === 'SELECT COUNT(*) AS count FROM stores') {
      return [[{ count: state.stores.length }]];
    }
    if (normalized === 'SELECT COUNT(*) AS count FROM ratings') {
      return [[{ count: state.ratings.length }]];
    }

    if (normalized.startsWith('SELECT id, name, email, address, role, created_at FROM users WHERE id = ?')) {
      const user = state.users.find((u) => u.id === Number(params[0]));
      return [user ? [user] : []];
    }

    if (normalized.startsWith('SELECT id, name, email, password_hash, address, role, created_at FROM users WHERE email = ?')) {
      const user = state.users.find((u) => u.email === params[0]);
      return [user ? [user] : []];
    }

    if (normalized.startsWith('SELECT id FROM users WHERE email = ?')) {
      const user = state.users.find((u) => u.email === params[0]);
      return [user ? [{ id: user.id }] : []];
    }

    if (normalized.startsWith('SELECT id, password_hash FROM users WHERE id = ?')) {
      const user = state.users.find((u) => u.id === Number(params[0]));
      return [user ? [{ id: user.id, password_hash: user.password_hash }] : []];
    }

    if (normalized.startsWith('SELECT id, name, role FROM users WHERE id = ?')) {
      const user = state.users.find((u) => u.id === Number(params[0]));
      return [user ? [{ id: user.id, name: user.name, role: user.role }] : []];
    }

    if (normalized.startsWith('INSERT INTO users')) {
      const [name, email, hash, address, role] = params;
      const id = state.nextUserId++;
      state.users.push({
        id,
        name,
        email,
        password_hash: hash,
        address,
        role,
        created_at: new Date(),
      });
      return [{ insertId: id }];
    }

    if (normalized.startsWith('UPDATE users SET password_hash = ? WHERE id = ?')) {
      const user = state.users.find((u) => u.id === Number(params[1]));
      if (user) user.password_hash = params[0];
      return [{ affectedRows: user ? 1 : 0 }];
    }

    if (normalized.startsWith('SELECT id FROM stores WHERE email = ?')) {
      const store = state.stores.find((s) => s.email === params[0]);
      return [store ? [{ id: store.id }] : []];
    }

    if (normalized.startsWith('SELECT id, name FROM stores WHERE id = ?')) {
      const store = state.stores.find((s) => s.id === Number(params[0]));
      return [store ? [{ id: store.id, name: store.name }] : []];
    }

    if (normalized.startsWith('INSERT INTO stores')) {
      const [name, email, address, ownerId] = params;
      const id = state.nextStoreId++;
      state.stores.push({
        id,
        name,
        email,
        address,
        owner_id: ownerId ?? null,
        created_at: new Date(),
      });
      return [{ insertId: id }];
    }

    if (normalized.startsWith('SELECT id FROM ratings WHERE user_id = ? AND store_id = ?')) {
      const rating = state.ratings.find(
        (r) => r.user_id === Number(params[0]) && r.store_id === Number(params[1])
      );
      return [rating ? [{ id: rating.id }] : []];
    }

    if (normalized.startsWith('INSERT INTO ratings')) {
      const [userId, storeId, ratingVal] = params;
      const existing = state.ratings.find(
        (r) => r.user_id === Number(userId) && r.store_id === Number(storeId)
      );
      if (existing) {
        existing.rating = Number(ratingVal);
        existing.updated_at = new Date();
        return [{ insertId: existing.id }];
      }
      const id = state.nextRatingId++;
      state.ratings.push({
        id,
        user_id: Number(userId),
        store_id: Number(storeId),
        rating: Number(ratingVal),
        created_at: new Date(),
        updated_at: new Date(),
      });
      return [{ insertId: id }];
    }

    if (normalized.includes('FROM ratings WHERE store_id = ?')) {
      const storeRatings = state.ratings.filter((r) => r.store_id === Number(params[0]));
      const avg =
        storeRatings.length > 0
          ? Number(
              (
                storeRatings.reduce((acc, r) => acc + r.rating, 0) / storeRatings.length
              ).toFixed(2)
            )
          : null;
      return [[{ overallRating: avg, ratingCount: storeRatings.length }]];
    }

    // Admin listUsers
    if (normalized.includes('FROM users u LEFT JOIN stores s ON s.owner_id = u.id')) {
      let filtered = [...state.users];
      let pIdx = 0;
      if (normalized.includes('u.name LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((u) => rx.test(u.name));
      }
      if (normalized.includes('u.email LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((u) => rx.test(u.email));
      }
      if (normalized.includes('u.address LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((u) => rx.test(u.address));
      }
      if (normalized.includes('u.role IN (')) {
        const roles = params.slice(pIdx);
        filtered = filtered.filter((u) => roles.includes(u.role));
      }
      return [
        filtered.map((u) => {
          const ownedStores = state.stores.filter((s) => s.owner_id === u.id).map((s) => s.id);
          const ownerRatings = state.ratings.filter((r) => ownedStores.includes(r.store_id));
          const avg =
            ownerRatings.length > 0
              ? Number(
                  (
                    ownerRatings.reduce((acc, r) => acc + r.rating, 0) / ownerRatings.length
                  ).toFixed(2)
                )
              : null;
          return {
            ...u,
            storeRating: avg,
            storeRatingCount: ownerRatings.length,
          };
        }),
      ];
    }

    // Admin getUserById store stats & owner dashboard store stats
    if (normalized.includes('FROM stores s LEFT JOIN ratings r ON r.store_id = s.id WHERE s.owner_id = ?')) {
      const ownerId = Number(params[0]);
      if (normalized.includes('GROUP BY s.id')) {
        const owned = state.stores.filter((s) => s.owner_id === ownerId);
        return [
          owned.map((s) => {
            const sr = state.ratings.filter((r) => r.store_id === s.id);
            const avg =
              sr.length > 0
                ? Number((sr.reduce((a, b) => a + b.rating, 0) / sr.length).toFixed(2))
                : null;
            return {
              id: s.id,
              name: s.name,
              email: s.email,
              address: s.address,
              avgRating: avg,
              averageRating: avg,
              ratingCount: sr.length,
              totalRatings: sr.length,
            };
          }),
        ];
      }
      const ownedIds = state.stores.filter((s) => s.owner_id === ownerId).map((s) => s.id);
      const allRatings = state.ratings.filter((r) => ownedIds.includes(r.store_id));
      const avg =
        allRatings.length > 0
          ? Number((allRatings.reduce((a, b) => a + b.rating, 0) / allRatings.length).toFixed(2))
          : null;
      return [[{ avgRating: avg, averageRating: avg, ratingCount: allRatings.length, totalRatings: allRatings.length }]];
    }

    // Owner dashboard ratings list
    if (normalized.includes('FROM ratings r INNER JOIN stores s ON s.id = r.store_id INNER JOIN users u ON u.id = r.user_id WHERE s.owner_id = ?')) {
      const ownerId = Number(params[0]);
      const ownedMap = new Map(
        state.stores.filter((s) => s.owner_id === ownerId).map((s) => [s.id, s])
      );
      const rows = state.ratings
        .filter((r) => ownedMap.has(r.store_id))
        .map((r) => {
          const user = state.users.find((u) => u.id === r.user_id);
          const store = ownedMap.get(r.store_id);
          return {
            id: r.id,
            rating: r.rating,
            submittedAt: r.created_at,
            updatedAt: r.updated_at,
            storeId: store.id,
            storeName: store.name,
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
            userAddress: user.address,
          };
        });
      return [rows];
    }

    // Admin listStores
    if (normalized.includes('FROM stores s LEFT JOIN users u ON u.id = s.owner_id LEFT JOIN ratings r ON r.store_id = s.id')) {
      let filtered = [...state.stores];
      let pIdx = 0;
      if (normalized.includes('s.name LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((s) => rx.test(s.name));
      }
      if (normalized.includes('s.email LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((s) => rx.test(s.email));
      }
      if (normalized.includes('s.address LIKE ?')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((s) => rx.test(s.address));
      }
      return [
        filtered.map((s) => {
          const owner = state.users.find((u) => u.id === s.owner_id);
          const sr = state.ratings.filter((r) => r.store_id === s.id);
          const avg =
            sr.length > 0
              ? Number((sr.reduce((a, b) => a + b.rating, 0) / sr.length).toFixed(2))
              : null;
          return {
            id: s.id,
            name: s.name,
            email: s.email,
            address: s.address,
            ownerId: s.owner_id,
            ownerName: owner?.name || null,
            rating: avg,
            ratingCount: sr.length,
            createdAt: s.created_at,
          };
        }),
      ];
    }

    // Normal User listStoresForUser
    if (normalized.includes('LEFT JOIN ratings r_user ON r_user.store_id = s.id AND r_user.user_id = ?')) {
      const userId = Number(params[0]);
      let filtered = [...state.stores];
      let pIdx = 1;
      if (normalized.includes('(s.name LIKE ? OR s.address LIKE ?)')) {
        const rx = likeToRegex(params[pIdx++]);
        pIdx++;
        filtered = filtered.filter((s) => rx.test(s.name) || rx.test(s.address));
      }
      if (normalized.includes('s.name LIKE ?') && !normalized.includes('(s.name LIKE ? OR s.address LIKE ?)')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((s) => rx.test(s.name));
      }
      if (normalized.includes('s.address LIKE ?') && !normalized.includes('(s.name LIKE ? OR s.address LIKE ?)')) {
        const rx = likeToRegex(params[pIdx++]);
        filtered = filtered.filter((s) => rx.test(s.address));
      }
      return [
        filtered.map((s) => {
          const sr = state.ratings.filter((r) => r.store_id === s.id);
          const avg =
            sr.length > 0
              ? Number((sr.reduce((a, b) => a + b.rating, 0) / sr.length).toFixed(2))
              : null;
          const ur = sr.find((r) => r.user_id === userId);
          return {
            id: s.id,
            name: s.name,
            address: s.address,
            email: s.email,
            overallRating: avg,
            ratingCount: sr.length,
            userRating: ur ? ur.rating : null,
          };
        }),
      ];
    }

    if (normalized.startsWith('SELECT s.id, s.name, s.email, s.address')) {
      const s = state.stores.find((st) => st.id === Number(params[0]));
      const owner = state.users.find((u) => u.id === s?.owner_id);
      return [
        s
          ? [
              {
                id: s.id,
                name: s.name,
                email: s.email,
                address: s.address,
                ownerId: s.owner_id,
                ownerName: owner?.name || null,
                createdAt: s.created_at,
              },
            ]
          : [],
      ];
    }

    throw new Error(`Unhandled mock SQL query: ${normalized}`);
  };

  return {
    query,
    getConnection: async () => ({
      query,
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    }),
    end: async () => {},
  };
}

test('Full end-to-end API flow across Admin, Normal User, and Store Owner roles', async () => {
  const mockPool = createInMemoryPool();
  setPool(mockPool);
  const app = createApp();

  // 1. Health check
  const healthRes = await request(app).get('/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.status, 'ok');

  // 2. Normal User signup validation & success
  const badSignup = await request(app).post('/api/auth/signup').send({
    name: 'Too Short',
    email: 'not-an-email',
    address: 'Valid address',
    password: 'weak',
  });
  assert.equal(badSignup.status, 400);

  const signupRes = await request(app).post('/api/auth/signup').send({
    name: 'Jonathan William Anderson',
    email: 'jonathan@example.com',
    address: '45 Elm Street, Seattle, WA',
    password: 'Password@123',
  });
  assert.equal(signupRes.status, 201);
  assert.equal(signupRes.body.user.role, ROLES.USER);
  const userToken = signupRes.body.token;

  // 3. RBAC enforcement: Normal User cannot access admin or owner routes
  const forbiddenAdmin = await request(app)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(forbiddenAdmin.status, 403);

  const forbiddenOwner = await request(app)
    .get('/api/owner/dashboard')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(forbiddenOwner.status, 403);

  // 4. Normal User lists stores, searches, submits rating, modifies rating
  const storesRes = await request(app)
    .get('/api/stores?name=Greenfield&address=Brooklyn')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(storesRes.status, 200);
  assert.equal(storesRes.body.stores.length, 1);
  assert.equal(storesRes.body.stores[0].userRating, null);

  const invalidRatingRes = await request(app)
    .post('/api/stores/1/rating')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ rating: 6 });
  assert.equal(invalidRatingRes.status, 400);

  const submitRatingRes = await request(app)
    .post('/api/stores/1/rating')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ rating: 4 });
  assert.equal(submitRatingRes.status, 201);
  assert.equal(submitRatingRes.body.userRating, 4);
  assert.equal(submitRatingRes.body.overallRating, 4);

  const modifyRatingRes = await request(app)
    .put('/api/stores/1/rating')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ rating: 5 });
  assert.equal(modifyRatingRes.status, 200);
  assert.equal(modifyRatingRes.body.userRating, 5);
  assert.equal(modifyRatingRes.body.overallRating, 5);

  // 5. Normal User updates password & logs in with new password
  const pwdUpdateRes = await request(app)
    .patch('/api/auth/password')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ currentPassword: 'Password@123', newPassword: 'NewPassword@99' });
  assert.equal(pwdUpdateRes.status, 200);

  const loginNewPwdRes = await request(app).post('/api/auth/login').send({
    email: 'jonathan@example.com',
    password: 'NewPassword@99',
  });
  assert.equal(loginNewPwdRes.status, 200);

  // 6. Store Owner logs in & checks dashboard
  const ownerLogin = await request(app).post('/api/auth/login').send({
    email: 'owner@storerating.local',
    password: 'Password@123',
  });
  assert.equal(ownerLogin.status, 200);
  const ownerToken = ownerLogin.body.token;

  const ownerDash = await request(app)
    .get('/api/owner/dashboard')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(ownerDash.status, 200);
  assert.equal(ownerDash.body.averageRating, 5);
  assert.equal(ownerDash.body.totalRatings, 1);
  assert.equal(ownerDash.body.ratings[0].userName, 'Jonathan William Anderson');

  // 7. System Administrator logs in, views stats, filters users/stores, inspects Store Owner rating, adds store & user
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@storerating.local',
    password: 'Password@123',
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;

  const dashStats = await request(app)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(dashStats.status, 200);
  assert.equal(dashStats.body.totalUsers, 3);
  assert.equal(dashStats.body.totalStores, 1);
  assert.equal(dashStats.body.totalRatings, 1);

  const ownerDetails = await request(app)
    .get('/api/admin/users/2')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(ownerDetails.status, 200);
  assert.equal(ownerDetails.body.user.role, ROLES.STORE_OWNER);
  assert.equal(ownerDetails.body.user.rating, 5);

  const addAdminRes = await request(app)
    .post('/api/admin/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Secondary System Administrator',
      email: 'admin2@storerating.local',
      address: '200 Capitol Street, DC',
      password: 'Password@123',
      role: ROLES.ADMIN,
    });
  assert.equal(addAdminRes.status, 201);

  const filterAdmins = await request(app)
    .get('/api/admin/users?role=ADMIN')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(filterAdmins.status, 200);
  assert.equal(filterAdmins.body.users.length, 2);

  const addStoreRes = await request(app)
    .post('/api/admin/stores')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Horizon Electronics & Appliances',
      email: 'horizon@storerating.local',
      address: '480 Horizon Boulevard, Austin, TX',
      createOwnerAccount: true,
      ownerPassword: 'Password@123',
    });
  assert.equal(addStoreRes.status, 201);
  assert.ok(addStoreRes.body.store.ownerId);
});
