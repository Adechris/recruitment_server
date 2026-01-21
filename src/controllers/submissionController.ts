import { Request, Response } from 'express';
import { pool } from '../config/database';

interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    type: 'user' | 'admin';
    role?: string;
  };
}

// Create or update submission details
export const createSubmission = async (req: AuthRequest, res: Response) => {
  try {
    const user_id = req.user!.id;
    const {
      application_id,
      phone,
      address,
      experience_years,
      education,
      skills,
      cover_letter
    } = req.body;

    console.log('Create submission request:', { application_id, phone, user_id });

    if (!application_id || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Application ID and phone are required'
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

    // Check if submission already exists
    const [existingSubmission] = await pool.execute(
      'SELECT id FROM submissions WHERE application_id = ?',
      [application_id]
    );

    if ((existingSubmission as any[]).length > 0) {
      // Update existing submission
      await pool.execute(`
        UPDATE submissions SET
          phone = ?, address = ?, years_of_experience = ?, 
          highest_qualification = ?, skills = ?, cover_letter = ?, updated_at = CURRENT_TIMESTAMP
        WHERE application_id = ?
      `, [
        phone, address, experience_years || 0, education || 'Not specified', skills, cover_letter || 'Not provided', application_id
      ]);

      res.json({
        success: true,
        message: 'Submission updated successfully'
      });
    } else {
      // Create new submission with required fields
      const [result] = await pool.execute(`
        INSERT INTO submissions (
          application_id, phone, address, years_of_experience, 
          highest_qualification, skills, school_attended, cover_letter
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        application_id, phone, address || '', experience_years || 0, education || 'Not specified', skills || '', 'Not provided', cover_letter || 'Not provided'
      ]);

      res.status(201).json({
        success: true,
        message: 'Submission created successfully',
        data: { submission_id: (result as any).insertId }
      });
    }
  } catch (error) {
    console.error('Submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create/update submission'
    });
  }
};

// Get submission details
export const getSubmission = async (req: AuthRequest, res: Response) => {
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
      'SELECT * FROM submissions WHERE application_id = ?',
      [application_id]
    );

    const submissionData = (submission as any[])[0];
    if (!submissionData) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    res.json({
      success: true,
      data: submissionData
    });
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch submission'
    });
  }
};

// Get submission by application ID (admin only)
export const getSubmissionByApplicationId = async (req: Request, res: Response) => {
  try {
    const { application_id } = req.params;

    const [submission] = await pool.execute(
      'SELECT * FROM submissions WHERE application_id = ?',
      [application_id]
    );

    const submissionData = (submission as any[])[0];
    if (!submissionData) {
      return res.json({
        success: true,
        data: null
      });
    }

    // Get exam results for this application
    const [examResults] = await pool.execute(`
      SELECT 
        ea.score, ea.pass_fail, ea.completed_at, ea.started_at,
        e.title as exam_title
      FROM exam_attempts ea
      JOIN exams e ON ea.exam_id = e.id
      JOIN applications a ON e.job_position_id = a.job_position_id
      WHERE a.id = ? AND ea.user_id = a.user_id
      ORDER BY ea.completed_at DESC
    `, [application_id]);

    res.json({
      success: true,
      data: {
        ...submissionData,
        exam_results: examResults
      }
    });
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch submission'
    });
  }
};

// Get all submissions (admin only)
export const getAllSubmissions = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        s.*, 
        u.firstname, u.lastname, u.email,
        jp.title as job_title,
        d.name as department_name,
        a.status as application_status
      FROM submissions s
      JOIN applications a ON s.application_id = a.id
      JOIN users u ON a.user_id = u.id
      JOIN job_positions jp ON a.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      ORDER BY s.created_at DESC
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch submissions'
    });
  }
};

// Review submission (admin only)
export const reviewSubmission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, admin_comment } = req.body;
    const admin_id = (req as any).user?.id;

    const validStatuses = ['pending', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const [result] = await pool.execute(`
      UPDATE submissions SET 
        status = ?, admin_comment = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [status, admin_comment, admin_id, id]);

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    res.json({
      success: true,
      message: 'Submission reviewed successfully'
    });
  } catch (error) {
    console.error('Review error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to review submission'
    });
  }
};