import { Router } from 'express';
import { createExam, getAllExams, getExamById, updateExam, toggleExamStatus, deleteExam, getAvailableExams } from '../controllers/examController';
import { addQuestion, getExamQuestions, getExamQuestionsForUser, updateQuestion, deleteQuestion } from '../controllers/questionController';
import { startExam, submitExam, getUserAttempts, getAllAttempts, reviewAttempt } from '../controllers/examAttemptController';
import { authenticateToken, requireAdmin, requireUser } from '../middleware/auth';

const router = Router();

// Exam management (admin only)
router.post('/', authenticateToken, requireAdmin, createExam);
router.get('/admin/all', authenticateToken, requireAdmin, getAllExams);
router.get('/:id', authenticateToken, getExamById);
router.put('/:id', authenticateToken, requireAdmin, updateExam);
router.put('/:id/toggle-status', authenticateToken, requireAdmin, toggleExamStatus);
router.delete('/:id', authenticateToken, requireAdmin, deleteExam);

// Question management (admin only)
router.post('/questions', authenticateToken, requireAdmin, addQuestion);
router.get('/:exam_id/questions/admin', authenticateToken, requireAdmin, getExamQuestions);
router.put('/questions/:id', authenticateToken, requireAdmin, updateQuestion);
router.delete('/questions/:id', authenticateToken, requireAdmin, deleteQuestion);

// User exam access
router.get('/available/user', authenticateToken, requireUser, getAvailableExams);
router.get('/:exam_id/questions', authenticateToken, requireUser, getExamQuestionsForUser);

// Exam attempts
router.post('/attempts/start', authenticateToken, requireUser, startExam);
router.post('/attempts/submit', authenticateToken, requireUser, submitExam);
router.get('/attempts/my-attempts', authenticateToken, requireUser, getUserAttempts);
router.get('/attempts/admin/all', authenticateToken, requireAdmin, getAllAttempts);
router.put('/attempts/admin/review/:id', authenticateToken, requireAdmin, reviewAttempt);

export default router;