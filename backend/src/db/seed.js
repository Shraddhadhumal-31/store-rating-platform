import bcrypt from 'bcryptjs';
import { getPool, closePool } from '../config/db.js';
import { ROLES } from '../constants/roles.js';

const SALT_ROUNDS = 10;

async function seed() {
  const pool = getPool();

  const defaultPasswordHash = await bcrypt.hash('Password@123', SALT_ROUNDS);

  const seedUsers = [
    {
      name: 'System Platform Administrator',
      email: 'admin@storerating.local',
      address: '100 Central Plaza, Suite 400, Metropolis, NY 10001',
      role: ROLES.ADMIN,
    },
    {
      name: 'Alexander Hamilton Store Owner',
      email: 'owner.greenfield@storerating.local',
      address: '215 Greenfield Avenue, Brooklyn, NY 11201',
      role: ROLES.STORE_OWNER,
    },
    {
      name: 'Catherine Elizabeth Marketplace',
      email: 'owner.horizon@storerating.local',
      address: '480 Horizon Boulevard, Austin, TX 78701',
      role: ROLES.STORE_OWNER,
    },
    {
      name: 'Benjamin Franklin Retail Owner',
      email: 'owner.lakeside@storerating.local',
      address: '742 Lakeside Drive, Chicago, IL 60611',
      role: ROLES.STORE_OWNER,
    },
    {
      name: 'Jonathan William Anderson',
      email: 'jonathan.anderson@storerating.local',
      address: '12 Maplewood Street, Portland, OR 97205',
      role: ROLES.USER,
    },
    {
      name: 'Victoria Marie Kensington',
      email: 'victoria.kensington@storerating.local',
      address: '89 Oakridge Terrace, Seattle, WA 98101',
      role: ROLES.USER,
    },
    {
      name: 'Christopher Michael Brooks',
      email: 'christopher.brooks@storerating.local',
      address: '304 Pinecrest Lane, Denver, CO 80202',
      role: ROLES.USER,
    },
  ];

  const userIdsByEmail = new Map();

  for (const user of seedUsers) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         address = VALUES(address),
         role = VALUES(role)`,
      [user.name, user.email, defaultPasswordHash, user.address, user.role]
    );
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [user.email]);
    userIdsByEmail.set(user.email, rows[0].id);
  }

  const seedStores = [
    {
      name: 'Greenfield Organic Grocery Market',
      email: 'contact@greenfieldmarket.local',
      address: '215 Greenfield Avenue, Brooklyn, NY 11201',
      ownerEmail: 'owner.greenfield@storerating.local',
    },
    {
      name: 'Horizon Electronics & Appliances',
      email: 'support@horizonelectronics.local',
      address: '480 Horizon Boulevard, Austin, TX 78701',
      ownerEmail: 'owner.horizon@storerating.local',
    },
    {
      name: 'Lakeside Artisanal Coffee Roasters',
      email: 'hello@lakesideroasters.local',
      address: '742 Lakeside Drive, Chicago, IL 60611',
      ownerEmail: 'owner.lakeside@storerating.local',
    },
    {
      name: 'Summit Outdoor Gear & Outfitters',
      email: 'info@summitoutfitters.local',
      address: '910 Mountain View Road, Boulder, CO 80302',
      ownerEmail: null,
    },
  ];

  const storeIdsByEmail = new Map();

  for (const store of seedStores) {
    const ownerId = store.ownerEmail ? userIdsByEmail.get(store.ownerEmail) : null;
    await pool.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         address = VALUES(address),
         owner_id = VALUES(owner_id)`,
      [store.name, store.email, store.address, ownerId]
    );
    const [rows] = await pool.query('SELECT id FROM stores WHERE email = ?', [store.email]);
    storeIdsByEmail.set(store.email, rows[0].id);
  }

  const seedRatings = [
    {
      userEmail: 'jonathan.anderson@storerating.local',
      storeEmail: 'contact@greenfieldmarket.local',
      rating: 5,
    },
    {
      userEmail: 'victoria.kensington@storerating.local',
      storeEmail: 'contact@greenfieldmarket.local',
      rating: 4,
    },
    {
      userEmail: 'christopher.brooks@storerating.local',
      storeEmail: 'contact@greenfieldmarket.local',
      rating: 5,
    },
    {
      userEmail: 'jonathan.anderson@storerating.local',
      storeEmail: 'support@horizonelectronics.local',
      rating: 3,
    },
    {
      userEmail: 'victoria.kensington@storerating.local',
      storeEmail: 'support@horizonelectronics.local',
      rating: 4,
    },
    {
      userEmail: 'christopher.brooks@storerating.local',
      storeEmail: 'hello@lakesideroasters.local',
      rating: 5,
    },
    {
      userEmail: 'jonathan.anderson@storerating.local',
      storeEmail: 'info@summitoutfitters.local',
      rating: 4,
    },
  ];

  for (const item of seedRatings) {
    const userId = userIdsByEmail.get(item.userEmail);
    const storeId = storeIdsByEmail.get(item.storeEmail);
    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating)`,
      [userId, storeId, item.rating]
    );
  }

  console.log('Seed completed successfully.');
  console.log('Demo credentials (password for all accounts: Password@123):');
  console.log('  Admin:       admin@storerating.local');
  console.log('  Normal User: jonathan.anderson@storerating.local');
  console.log('  Store Owner: owner.greenfield@storerating.local');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
