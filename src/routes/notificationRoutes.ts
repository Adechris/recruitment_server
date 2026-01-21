import { Router } from 'express';
import { 
  getUserNotifications, 
  getAdminNotifications, 
  markAsRead, 
  markAllAsRead, 
  deleteNotification 
} from '../controllers/notificationController';
import { authenticateToken, requireUser, requireAdmin } from '../middleware/auth';

const router = Router();

// User routes
router.get('/user', authenticateToken, requireUser, getUserNotifications);
router.put('/user/:id/read', authenticateToken, requireUser, markAsRead);
router.put('/user/read-all', authenticateToken, requireUser, markAllAsRead);
router.delete('/user/:id', authenticateToken, requireUser, deleteNotification);

// Admin routes
router.get('/admin', authenticateToken, requireAdmin, getAdminNotifications);
router.put('/admin/:id/read', authenticateToken, requireAdmin, markAsRead);
router.put('/admin/read-all', authenticateToken, requireAdmin, markAllAsRead);
router.delete('/admin/:id', authenticateToken, requireAdmin, deleteNotification);

export default router;