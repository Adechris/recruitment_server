import { Router } from 'express';
import { createSubmission, getSubmission, getAllSubmissions, reviewSubmission, getSubmissionByApplicationId } from '../controllers/submissionController';
import { authenticateToken, requireUser, requireAdmin } from '../middleware/auth';

const router = Router();

// User routes
router.post('/', authenticateToken, requireUser, createSubmission);
router.get('/:application_id', authenticateToken, requireUser, getSubmission);

// Admin routes
router.get('/admin/all', authenticateToken, requireAdmin, getAllSubmissions);
router.get('/application/:application_id', authenticateToken, requireAdmin, getSubmissionByApplicationId);
router.put('/admin/review/:id', authenticateToken, requireAdmin, reviewSubmission);

export default router;