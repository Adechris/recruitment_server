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

// Create exam (admin only)
export const createExam = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, job_position_id, duration_minutes } = req.body;
    const created_by = req.user!.id;

    if (!title || !job_position_id) {
      return res.status(400).json({
        success: false,
        message: 'Title and job position are required'
      });
    }

    // Verify job position exists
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

    const [result] = await pool.execute(
      'INSERT INTO exams (title, description, job_position_id, created_by, duration_minutes) VALUES (?, ?, ?, ?, ?)',
      [title, description, job_position_id, created_by, duration_minutes || 60]
    );

    res.status(201).json({
      success: true,
      message: 'Exam created successfully',
      data: {
        exam_id: (result as any).insertId,
        title,
        job_position_id,
        duration_minutes: duration_minutes || 60
      }
    });
  } catch (error) {
    console.error('Error creating exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create exam'
    });
  }
};

// Get all exams (admin only)
export const getAllExams = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        e.id, e.title, e.description, e.duration_minutes, e.is_activated, e.created_at,
        jp.title as job_title,
        d.name as department_name,
        a.firstname as created_by_name,
        COUNT(q.id) as question_count
      FROM exams e
      JOIN job_positions jp ON e.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      JOIN admins a ON e.created_by = a.id
      LEFT JOIN questions q ON e.id = q.exam_id
      GROUP BY e.id
      ORDER BY e.created_at DESC
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching exams:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exams'
    });
  }
};

// Get exam by ID
export const getExamById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [examRows] = await pool.execute(`
      SELECT 
        e.id, e.title, e.description, e.duration_minutes, e.is_activated,
        jp.title as job_title,
        d.name as department_name
      FROM exams e
      JOIN job_positions jp ON e.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      WHERE e.id = ?
    `, [id]);

    const exam = (examRows as any[])[0];
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    res.json({
      success: true,
      data: exam
    });
  } catch (error) {
    console.error('Error fetching exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exam'
    });
  }
};

// Activate/Deactivate exam (admin only)
export const toggleExamStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { is_activated } = req.body;

    const [result] = await pool.execute(
      'UPDATE exams SET is_activated = ? WHERE id = ?',
      [is_activated, id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    res.json({
      success: true,
      message: `Exam ${is_activated ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Error updating exam status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update exam status'
    });
  }
};

// Update exam (admin only)
export const updateExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, job_position_id, duration_minutes } = req.body;

    if (!title || !job_position_id) {
      return res.status(400).json({
        success: false,
        message: 'Title and job position are required'
      });
    }

    const [result] = await pool.execute(
      'UPDATE exams SET title = ?, description = ?, job_position_id = ?, duration_minutes = ? WHERE id = ?',
      [title, description, job_position_id, duration_minutes || 60, id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    res.json({
      success: true,
      message: 'Exam updated successfully'
    });
  } catch (error) {
    console.error('Error updating exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update exam'
    });
  }
};

// Delete exam (admin only)
export const deleteExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM exams WHERE id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    res.json({
      success: true,
      message: 'Exam deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete exam'
    });
  }
};

// Get available exams for user
 // Get available exams for user - FIXED VERSION
export const getAvailableExams = async (req: AuthRequest, res: Response) => {
  try {
    const user_id = req.user!.id;

    // SOLUTION 1: Remove DISTINCT if not needed (Recommended)
    const [rows] = await pool.execute(`
      SELECT
        e.id, e.title, e.description, e.duration_minutes,
        jp.title as job_title,
        d.name as department_name,
        CASE WHEN ea.id IS NOT NULL THEN 1 ELSE 0 END as already_attempted
      FROM exams e
      JOIN job_positions jp ON e.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      JOIN applications a ON a.job_position_id = jp.id
      LEFT JOIN exam_attempts ea ON ea.exam_id = e.id AND ea.user_id = ?
      WHERE e.is_activated = 1 
        AND a.user_id = ? 
        AND a.status IN ('shortlisted', 'exam')
      ORDER BY e.created_at DESC
    `, [user_id, user_id]);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching available exams:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available exams'
    });
  }
};


// export const getAvailableExams = async (req: AuthRequest, res: Response) => {
//   try {
//     const user_id = req.user!.id;

//     const [rows] = await pool.execute(`
//       SELECT DISTINCT
//         e.id, e.title, e.description, e.duration_minutes, e.created_at,
//         jp.title as job_title,
//         d.name as department_name,
//         CASE WHEN ea.id IS NOT NULL THEN 1 ELSE 0 END as already_attempted
//       FROM exams e
//       JOIN job_positions jp ON e.job_position_id = jp.id
//       JOIN departments d ON jp.department_id = d.id
//       JOIN applications a ON a.job_position_id = jp.id
//       LEFT JOIN exam_attempts ea ON ea.exam_id = e.id AND ea.user_id = ?
//       WHERE e.is_activated = 1 
//         AND a.user_id = ? 
//         AND a.status IN ('shortlisted', 'exam')
//       ORDER BY e.created_at DESC
//     `, [user_id, user_id]);

//     res.json({
//       success: true,
//       data: rows
//     });
//   } catch (error) {
//     console.error('Error fetching available exams:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to fetch available exams'
//     });
//   }
// };


// export const getAvailableExams = async (req: AuthRequest, res: Response) => {
//   try {
//     const user_id = req.user!.id;

//     const [rows] = await pool.execute(`
//       SELECT
//         e.id, e.title, e.description, e.duration_minutes,
//         jp.title as job_title,
//         d.name as department_name,
//         CASE WHEN ea.id IS NOT NULL THEN 1 ELSE 0 END as already_attempted
//       FROM exams e
//       JOIN job_positions jp ON e.job_position_id = jp.id
//       JOIN departments d ON jp.department_id = d.id
//       JOIN applications a ON a.job_position_id = jp.id
//       LEFT JOIN exam_attempts ea ON ea.exam_id = e.id AND ea.user_id = ?
//       WHERE e.is_activated = 1 
//         AND a.user_id = ? 
//         AND a.status IN ('shortlisted', 'exam')
//       GROUP BY e.id, e.title, e.description, e.duration_minutes, jp.title, d.name, ea.id
//       ORDER BY e.created_at DESC
//     `, [user_id, user_id]);

//     res.json({
//       success: true,
//       data: rows
//     });
//   } catch (error) {
//     console.error('Error fetching available exams:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to fetch available exams'
//     });
//   }
// };

 