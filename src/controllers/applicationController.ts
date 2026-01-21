import { Request, Response } from 'express';
import { pool } from '../config/database';
import { createNotification } from './notificationController';

interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    type: 'user' | 'admin';
    role?: string;
  };
}

// Apply for a job (user only)
export const applyForJob = async (req: AuthRequest, res: Response) => {
  try {
    const { job_position_id } = req.body;
    const user_id = req.user!.id;

    console.log('Apply for job request:', { job_position_id, user_id });

    if (!job_position_id) {
      return res.status(400).json({
        success: false,
        message: 'Job position ID is required'
      });
    }

    // Check if job exists
    const [jobCheck] = await pool.execute(
      'SELECT id FROM job_positions WHERE id = ?',
      [job_position_id]
    );

    if ((jobCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job position not found'
      });
    }

    // Check if user already applied
    const [existingApp] = await pool.execute(
      'SELECT id FROM applications WHERE user_id = ? AND job_position_id = ?',
      [user_id, job_position_id]
    );

    if ((existingApp as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied for this position'
      });
    }

    // Create application
    const [result] = await pool.execute(
      'INSERT INTO applications (user_id, job_position_id, status) VALUES (?, ?, ?)',
      [user_id, job_position_id, 'pending']
    );

    const applicationId = (result as any).insertId;
    console.log('Application created with ID:', applicationId);

    // Get job title for notification
    const [jobInfo] = await pool.execute(
      'SELECT title FROM job_positions WHERE id = ?',
      [job_position_id]
    );
    const jobTitle = (jobInfo as any[])[0]?.title || 'Unknown Position';

    // Create notification for user
    await createNotification(
      user_id,
      null,
      'Application Submitted',
      `Your application for ${jobTitle} has been submitted successfully and is under review.`,
      'success',
      'application'
    );

    // Create notification for admins (get all admins)
    const [admins] = await pool.execute('SELECT id FROM admins');
    for (const admin of admins as any[]) {
      await createNotification(
        null,
        admin.id,
        'New Application Received',
        `A new application has been submitted for ${jobTitle}.`,
        'info',
        'application'
      );
    }

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        application_id: applicationId,
        job_position_id,
        status: 'pending'
      }
    });
  } catch (error) {
    console.error('Error applying for job:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit application'
    });
  }
};

// Get user's applications
export const getUserApplications = async (req: AuthRequest, res: Response) => {
  try {
    const user_id = req.user!.id;

    const [rows] = await pool.execute(`
      SELECT 
        a.id, a.status, a.applied_at, a.job_position_id,
        jp.title as job_title, jp.description as job_description,
        d.name as department_name
      FROM applications a
      JOIN job_positions jp ON a.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      WHERE a.user_id = ?
      ORDER BY a.applied_at DESC
    `, [user_id]);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
};

// Get all applications (admin only)
export const getAllApplications = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        a.id, a.status, a.applied_at, a.job_position_id,
        u.firstname, u.lastname, u.email,
        jp.title as job_title,
        d.name as department_name
      FROM applications a
      JOIN users u ON a.user_id = u.id
      JOIN job_positions jp ON a.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      ORDER BY a.applied_at DESC
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
};

// Update application status (admin only)
export const updateApplicationStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'shortlisted', 'exam', 'interview', 'hired', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const [result] = await pool.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [status, id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      message: 'Application status updated successfully'
    });
  } catch (error) {
    console.error('Error updating application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update application status'
    });
  }
};

// Delete application (hard delete for now - admin only)
export const deleteApplication = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM applications WHERE id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      message: 'Application deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete application'
    });
  }
};