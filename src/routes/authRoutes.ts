import { Router } from 'express';
import { registerUser, loginUser, loginAdmin, registerAdmin, updateProfile, changePassword, getAdminProfile, updateAdminProfile, changeAdminPassword, forgotPassword, resetPassword } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// User routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.put('/profile', authenticateToken, updateProfile);
router.put('/change-password', authenticateToken, changePassword);

// Password reset routes
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Admin routes
router.post('/admin/register', registerAdmin);
router.post('/admin/login', loginAdmin);
router.get('/admin/profile', authenticateToken, getAdminProfile);
router.put('/admin/profile', authenticateToken, updateAdminProfile);
router.put('/admin/change-password', authenticateToken, changeAdminPassword);

export default router;