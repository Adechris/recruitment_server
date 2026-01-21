import { Router } from 'express';
import { uploadApplicationFiles, getApplicationFiles, downloadFile, deleteFile } from '../controllers/uploadController';
import { authenticateToken, requireUser } from '../middleware/auth';
import { uploadFields } from '../config/multer';

const router = Router();

// Upload files for application
router.post('/application', authenticateToken, requireUser, uploadFields, uploadApplicationFiles);

// Get files for application
router.get('/application/:application_id', authenticateToken, requireUser, getApplicationFiles);

// Download file (public with proper validation)
router.get('/download/:filename', downloadFile);

// Delete file
router.delete('/application/:application_id/:file_type', authenticateToken, requireUser, deleteFile);

export default router;