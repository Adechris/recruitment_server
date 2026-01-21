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

// Start exam attempt
export const startExam = async (req: AuthRequest, res: Response) => {
  try {
    const { exam_id } = req.body;
    const user_id = req.user!.id;

    if (!exam_id) {
      return res.status(400).json({
        success: false,
        message: 'Exam ID is required'
      });
    }

    // Check if exam exists and is activated
    const [examCheck] = await pool.execute(
      'SELECT id, title, duration_minutes FROM exams WHERE id = ? AND is_activated = 1',
      [exam_id]
    );

    if ((examCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found or not activated'
      });
    }

    // Check if user already attempted this exam
    const [existingAttempt] = await pool.execute(
      'SELECT id FROM exam_attempts WHERE user_id = ? AND exam_id = ?',
      [user_id, exam_id]
    );

    if ((existingAttempt as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You have already attempted this exam'
      });
    }

    // Check if user is eligible (has application for this exam's job position)
    const [eligibilityCheck] = await pool.execute(`
      SELECT a.id FROM applications a
      JOIN exams e ON e.job_position_id = a.job_position_id
      WHERE a.user_id = ? AND e.id = ? AND a.status IN ('shortlisted', 'exam')
    `, [user_id, exam_id]);

    if ((eligibilityCheck as any[]).length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not eligible to take this exam'
      });
    }

    // Create exam attempt
    const [result] = await pool.execute(
      'INSERT INTO exam_attempts (user_id, exam_id, started_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
      [user_id, exam_id]
    );

    const attempt_id = (result as any).insertId;

    res.status(201).json({
      success: true,
      message: 'Exam started successfully',
      data: {
        attempt_id,
        exam_id,
        duration_minutes: (examCheck as any[])[0].duration_minutes,
        started_at: new Date()
      }
    });
  } catch (error) {
    console.error('Error starting exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start exam'
    });
  }
};

// Submit exam answers
export const submitExam = async (req: AuthRequest, res: Response) => {
  try {
    const { attempt_id, answers } = req.body;
    const user_id = req.user!.id;

    if (!attempt_id || !answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: 'Attempt ID and answers array are required'
      });
    }

    // Verify attempt belongs to user and is not completed
    const [attemptCheck] = await pool.execute(
      'SELECT id, exam_id FROM exam_attempts WHERE id = ? AND user_id = ? AND completed_at IS NULL',
      [attempt_id, user_id]
    );

    if ((attemptCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam attempt not found or already completed'
      });
    }

    const exam_id = (attemptCheck as any[])[0].exam_id;

    // Get correct answers
    const [questions] = await pool.execute(
      'SELECT id, correct_option FROM questions WHERE exam_id = ?',
      [exam_id]
    );

    const questionRows = questions as any[];
    const correctAnswers = new Map();
    questionRows.forEach(q => {
      correctAnswers.set(q.id, q.correct_option);
    });

    // Process answers and calculate score
    let correctCount = 0;
    const totalQuestions = questionRows.length;

    for (const answer of answers) {
      const { question_id, selected_option } = answer;
      const isCorrect = correctAnswers.get(question_id) === selected_option;
      
      if (isCorrect) correctCount++;

      // Insert answer
      await pool.execute(
        'INSERT INTO exam_answers (attempt_id, question_id, selected_option, is_correct) VALUES (?, ?, ?, ?)',
        [attempt_id, question_id, selected_option, isCorrect]
      );
    }

    // Calculate score percentage
    const score = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;
    const passFail = score >= 60 ? 'pass' : 'fail'; // 60% passing grade

    // Update exam attempt
    await pool.execute(
      'UPDATE exam_attempts SET score = ?, pass_fail = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [score, passFail, attempt_id]
    );

    // Get user and exam details for notification
    const [userDetails] = await pool.execute(
      'SELECT firstname, lastname FROM users WHERE id = ?',
      [user_id]
    );
    const [examDetails] = await pool.execute(
      'SELECT title FROM exams WHERE id = ?',
      [exam_id]
    );

    const user = (userDetails as any[])[0];
    const exam = (examDetails as any[])[0];

    // Create notification for all admins
    const [admins] = await pool.execute('SELECT id FROM admins');
    const adminRows = admins as any[];

    for (const admin of adminRows) {
      await pool.execute(
        `INSERT INTO notifications (admin_id, title, message, type, category, created_at) 
         VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          admin.id,
          'Exam Completed',
          `${user.firstname} ${user.lastname} has completed the exam "${exam.title}" with a score of ${Math.round(score)}% (${passFail.toUpperCase()})`,
          'info',
          'exam'
        ]
      );
    }

    res.json({
      success: true,
      message: 'Exam submitted successfully! You will be contacted soon regarding the results.',
      data: {
        submitted: true
      }
    });
  } catch (error) {
    console.error('Error submitting exam:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit exam'
    });
  }
};

// Get user's exam attempts
export const getUserAttempts = async (req: AuthRequest, res: Response) => {
  try {
    const user_id = req.user!.id;

    const [rows] = await pool.execute(`
      SELECT 
        ea.id, ea.started_at, ea.completed_at,
        e.title as exam_title,
        jp.title as job_title,
        d.name as department_name
      FROM exam_attempts ea
      JOIN exams e ON ea.exam_id = e.id
      JOIN job_positions jp ON e.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      WHERE ea.user_id = ?
      ORDER BY ea.started_at DESC
    `, [user_id]);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching attempts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exam attempts'
    });
  }
};

// Get all exam attempts (admin only)
export const getAllAttempts = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        ea.id, ea.score, ea.pass_fail, ea.started_at, ea.completed_at, ea.remarks,
        u.firstname, u.lastname, u.email,
        e.title as exam_title,
        jp.title as job_title,
        d.name as department_name
      FROM exam_attempts ea
      JOIN users u ON ea.user_id = u.id
      JOIN exams e ON ea.exam_id = e.id
      JOIN job_positions jp ON e.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      ORDER BY ea.started_at DESC
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching attempts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exam attempts'
    });
  }
};

// Review exam attempt (admin only)
export const reviewAttempt = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { remarks, pass_fail } = req.body;
    const reviewed_by = (req as any).user?.id;

    if (pass_fail && !['pass', 'fail'].includes(pass_fail)) {
      return res.status(400).json({
        success: false,
        message: 'Pass/fail status must be "pass" or "fail"'
      });
    }

    const [result] = await pool.execute(
      'UPDATE exam_attempts SET remarks = ?, pass_fail = ?, reviewed_by = ? WHERE id = ?',
      [remarks, pass_fail, reviewed_by, id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam attempt not found'
      });
    }

    res.json({
      success: true,
      message: 'Exam attempt reviewed successfully'
    });
  } catch (error) {
    console.error('Error reviewing attempt:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to review exam attempt'
    });
  }
};