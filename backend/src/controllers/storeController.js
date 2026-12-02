import { listStoresForUser, submitOrUpdateRating } from '../services/storeService.js';
import { validateRating } from '../validators/schemas.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getStores(req, res, next) {
  try {
    const stores = await listStoresForUser({
      userId: req.user.id,
      search: req.query.search,
      name: req.query.name,
      address: req.query.address,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    });
    res.status(200).json({ stores });
  } catch (err) {
    next(err);
  }
}

function parseStoreAndRating(req) {
  const storeId = Number(req.params.storeId);
  if (!Number.isInteger(storeId) || storeId <= 0) {
    throw new AppError(400, 'Invalid store ID.');
  }
  const ratingErr = validateRating(req.body?.rating);
  if (ratingErr) {
    throw new AppError(400, ratingErr, [{ field: 'rating', message: ratingErr }]);
  }
  return { storeId, rating: Number(req.body.rating) };
}

export async function submitRating(req, res, next) {
  try {
    const { storeId, rating } = parseStoreAndRating(req);
    const result = await submitOrUpdateRating({
      userId: req.user.id,
      storeId,
      rating,
      requireExisting: false,
    });
    res.status(result.isUpdate ? 200 : 201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateRating(req, res, next) {
  try {
    const { storeId, rating } = parseStoreAndRating(req);
    const result = await submitOrUpdateRating({
      userId: req.user.id,
      storeId,
      rating,
      requireExisting: true,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
