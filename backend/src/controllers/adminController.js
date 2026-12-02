import {
  getDashboardStats,
  listUsers,
  getUserById,
  createUser,
  listStores,
  createStore,
} from '../services/adminService.js';
import { AppError } from '../middleware/errorHandler.js';

export async function dashboard(_req, res, next) {
  try {
    const stats = await getDashboardStats();
    res.status(200).json(stats);
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req, res, next) {
  try {
    const users = await listUsers({
      name: req.query.name,
      email: req.query.email,
      address: req.query.address,
      role: req.query.role,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    });
    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
}

export async function getUserDetails(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(400, 'Invalid user ID.');
    }
    const user = await getUserById(userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function addUser(req, res, next) {
  try {
    const user = await createUser(req.body);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function getStores(req, res, next) {
  try {
    const stores = await listStores({
      name: req.query.name,
      email: req.query.email,
      address: req.query.address,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    });
    res.status(200).json({ stores });
  } catch (err) {
    next(err);
  }
}

export async function addStore(req, res, next) {
  try {
    const store = await createStore(req.body);
    res.status(201).json({ store });
  } catch (err) {
    next(err);
  }
}
