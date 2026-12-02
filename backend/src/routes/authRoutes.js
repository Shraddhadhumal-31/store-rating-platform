import { Router } from 'express';
import {
  signup,
  login,
  me,
  updatePassword,
  logout,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  validateSignupPayload,
  validateLoginPayload,
  validateUpdatePasswordPayload,
} from '../validators/schemas.js';

const router = Router();

router.post('/signup', validateBody(validateSignupPayload), signup);
router.post('/login', validateBody(validateLoginPayload), login);
router.get('/me', authenticate, me);
router.patch('/password', authenticate, validateBody(validateUpdatePasswordPayload), updatePassword);
router.post('/logout', authenticate, logout);

export default router;
