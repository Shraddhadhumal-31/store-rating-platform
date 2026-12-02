import { getOwnerDashboard } from '../services/ownerService.js';

export async function dashboard(req, res, next) {
  try {
    const data = await getOwnerDashboard({
      ownerId: req.user.id,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
