import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure upload directories exist
const ensureDirectoryExists = (dirPath: string) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = '';
    
    switch (file.fieldname) {
      case 'resume':
        uploadPath = path.join(__dirname, '../../uploads/resumes');
        break;
      case 'cover_letter_file':
        uploadPath = path.join(__dirname, '../../uploads/cover_letters');
        break;
      case 'certificates':
        uploadPath = path.join(__dirname, '../../uploads/certificates');
        break;
      default:
        uploadPath = path.join(__dirname, '../../uploads/documents');
    }
    
    ensureDirectoryExists(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const userId = (req as any).user?.id || 'anonymous';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `${userId}_${timestamp}_${file.fieldname}${ext}`;
    cb(null, filename);
  }
});

// File filter
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes: { [key: string]: string[] } = {
    resume: ['.pdf', '.doc', '.docx'],
    cover_letter_file: ['.pdf', '.doc', '.docx'],
    certificates: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.zip'],
    documents: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png']
  };

  const ext = path.extname(file.originalname).toLowerCase();
  const fieldAllowedTypes = allowedTypes[file.fieldname] || allowedTypes.documents;

  if (fieldAllowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type for ${file.fieldname}. Allowed: ${fieldAllowedTypes.join(', ')}`));
  }
};

// Multer configuration
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Max 5 files per request
  }
});

// Multiple file upload configurations
export const uploadFields = upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'cover_letter_file', maxCount: 1 },
  { name: 'certificates', maxCount: 3 }
]);

export const uploadSingle = (fieldName: string) => upload.single(fieldName);