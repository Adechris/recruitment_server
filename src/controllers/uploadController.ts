import { Request, Response } from 'express';
import { pool } from '../config/database';
import path from 'path';
import fs from 'fs';

interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    type: 'user' | 'admin';
    role?: string;
  };
}

// Upload files for application submission
export const uploadApplicationFiles = async (req: AuthRequest, res: Response) => {
  try {
    const user_id = req.user!.id;
    const { application_id } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!application_id) {
      return res.status(400).json({
        success: false,
        message: 'Application ID is required'
      });
    }

    // Verify application belongs to user
    const [appCheck] = await pool.execute(
      'SELECT id FROM applications WHERE id = ? AND user_id = ?',
      [application_id, user_id]
    );

    if ((appCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or access denied'
      });
    }

    // Prepare file paths using new database columns
    const filePaths: any = {};
    
    if (files.resume && files.resume[0]) {
      filePaths.resume_pdf_path = files.resume[0].path;
    }
    
    if (files.cover_letter_file && files.cover_letter_file[0]) {
      filePaths.cover_letter_file_path = files.cover_letter_file[0].path;
    }
    
    if (files.certificates && files.certificates.length > 0) {
      filePaths.certificates_path = files.certificates.map(f => f.path).join(',');
    }

    // Check if submission already exists
    const [existingSubmission] = await pool.execute(
      'SELECT id FROM submissions WHERE application_id = ?',
      [application_id]
    );

    if ((existingSubmission as any[]).length > 0) {
      // Update existing submission
      const updateFields = Object.keys(filePaths).map(key => `${key} = ?`).join(', ');
      const updateValues = Object.values(filePaths);
      
      await pool.execute(
        `UPDATE submissions SET ${updateFields} WHERE application_id = ?`,
        [...updateValues, application_id]
      );
    } else {
      // Create new submission with basic info and files
      const { phone, address, experience_years, education, skills, cover_letter } = req.body;
      
      await pool.execute(`
        INSERT INTO submissions (
          application_id, phone, address, years_of_experience, highest_qualification, skills, school_attended, cover_letter,
          ${Object.keys(filePaths).join(', ')}
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ${Object.keys(filePaths).map(() => '?').join(', ')})
      `, [application_id, phone, address || '', experience_years || 0, education || 'Not specified', skills || '', cover_letter || 'Not provided', cover_letter || 'Not provided', ...Object.values(filePaths)]);
    }

    res.json({
      success: true,
      message: 'Files uploaded successfully',
      data: {
        uploaded_files: Object.keys(filePaths),
        file_count: Object.keys(files).reduce((count, key) => count + files[key].length, 0)
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      message: 'File upload failed'
    });
  }
};

// Get uploaded files for an application
export const getApplicationFiles = async (req: AuthRequest, res: Response) => {
  try {
    const { application_id } = req.params;
    const user_id = req.user!.id;

    // Verify access
    const [appCheck] = await pool.execute(
      'SELECT id FROM applications WHERE id = ? AND user_id = ?',
      [application_id, user_id]
    );

    if ((appCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or access denied'
      });
    }

    const [submission] = await pool.execute(
      'SELECT resume_pdf_path, cover_letter_file_path, certificates_path FROM submissions WHERE application_id = ?',
      [application_id]
    );

    const submissionData = (submission as any[])[0];
    if (!submissionData) {
      return res.status(404).json({
        success: false,
        message: 'No files uploaded for this application'
      });
    }

    res.json({
      success: true,
      data: submissionData
    });
  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch files'
    });
  }
};

// Download file
export const downloadFile = async (req: Request, res: Response) => {
  try {
    const { filename } = req.params;
    const { type } = req.query;
    
    let filePath = '';
    switch (type) {
      case 'resume':
        filePath = path.join(__dirname, '../../uploads/resumes', filename);
        break;
      case 'cover_letter_file':
        filePath = path.join(__dirname, '../../uploads/cover_letters', filename);
        break;
      case 'certificates':
        filePath = path.join(__dirname, '../../uploads/certificates', filename);
        break;
      case 'documents':
        filePath = path.join(__dirname, '../../uploads/documents', filename);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid file type'
        });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: 'File download failed'
    });
  }
};

// Delete uploaded file
export const deleteFile = async (req: AuthRequest, res: Response) => {
  try {
    const { application_id, file_type } = req.params;
    const user_id = req.user!.id;

    // Verify access
    const [appCheck] = await pool.execute(
      'SELECT id FROM applications WHERE id = ? AND user_id = ?',
      [application_id, user_id]
    );

    if ((appCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or access denied'
      });
    }

    const fieldMap: { [key: string]: string } = {
      resume: 'resume_pdf_path',
      cover_letter_file: 'cover_letter_file_path',
      certificates: 'certificates_path'
    };

    const dbField = fieldMap[file_type];
    if (!dbField) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type'
      });
    }

    // Get current file path
    const [submission] = await pool.execute(
      `SELECT ${dbField} FROM submissions WHERE application_id = ?`,
      [application_id]
    );

    const submissionData = (submission as any[])[0];
    if (!submissionData || !submissionData[dbField]) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Delete physical file(s)
    const filePaths = submissionData[dbField].split(',');
    filePaths.forEach((filePath: string) => {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    // Update database
    await pool.execute(
      `UPDATE submissions SET ${dbField} = NULL WHERE application_id = ?`,
      [application_id]
    );

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      message: 'File deletion failed'
    });
  }
};