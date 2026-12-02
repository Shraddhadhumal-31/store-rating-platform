import { Router } from 'express';
import { getStores, submitRating, updateRating } from '../controllers/storeController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

router.use(authenticate, authorize(ROLES.USER));

router.get('/', getStores);
router.post('/:storeId/rating', submitRating);
router.put('/:storeId/rating', updateRating);

export default router;
