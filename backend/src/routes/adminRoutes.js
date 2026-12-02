import { Router } from 'express';
import {
  dashboard,
  getUsers,
  getUserDetails,
  addUser,
  getStores,
  addStore,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../constants/roles.js';
import {
  validateAdminCreateUserPayload,
  validateAdminCreateStorePayload,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/dashboard', dashboard);
router.get('/users', getUsers);
router.get('/users/:id', getUserDetails);
router.post('/users', validateBody(validateAdminCreateUserPayload), addUser);
router.get('/stores', getStores);
router.post('/stores', validateBody(validateAdminCreateStorePayload), addStore);

export default router;
