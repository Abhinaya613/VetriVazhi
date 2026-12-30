import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  adminLogin,
  adminLogout,
  getAdminMe
} from '../controllers/authController';
import { protect, adminOnly } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);

// Dedicated Admin Authentication (no public admin registration)
router.post('/admin/login', adminLogin);
router.post('/admin/logout', adminLogout);
router.get('/admin/me', protect, adminOnly, getAdminMe);

export default router;
