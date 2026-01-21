import { Router } from 'express';
import { applyForJob, getUserApplications, getAllApplications, updateApplicationStatus, deleteApplication } from '../controllers/applicationController';
import { authenticateToken, requireAdmin, requireUser } from '../middleware/auth';

const router = Router();

// User routes
router.post('/apply', authenticateToken, requireUser, applyForJob);
router.get('/my-applications', authenticateToken, requireUser, getUserApplications);

// Admin routes
router.get('/all', authenticateToken, requireAdmin, getAllApplications);
router.put('/:id/status', authenticateToken, requireAdmin, updateApplicationStatus);
router.delete('/:id', authenticateToken, requireAdmin, deleteApplication);

export default router;