import { Router } from 'express';
import { dashboard } from '../controllers/ownerController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

router.use(authenticate, authorize(ROLES.STORE_OWNER));

router.get('/dashboard', dashboard);

export default router;
