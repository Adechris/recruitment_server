import { Router } from 'express';
import { getDashboardStats, getRecentApplications } from '../controllers/dashboardController';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

// Admin dashboard routes
router.get('/stats', authenticateToken, requireAdmin, getDashboardStats);
router.get('/recent-applications', authenticateToken, requireAdmin, getRecentApplications);

export default router;