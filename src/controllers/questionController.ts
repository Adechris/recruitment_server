import { Request, Response } from 'express';
import { pool } from '../config/database';

// Add question to exam (admin only)
export const addQuestion = async (req: Request, res: Response) => {
  try {
    const { exam_id, question_text, option_a, option_b, option_c, option_d, correct_option } = req.body;

    if (!exam_id || !question_text || !option_a || !option_b || !option_c || !option_d || !correct_option) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    const validOptions = ['A', 'B', 'C', 'D'];
    if (!validOptions.includes(correct_option)) {
      return res.status(400).json({
        success: false,
        message: 'Correct option must be A, B, C, or D'
      });
    }

    // Verify exam exists
    const [examCheck] = await pool.execute(
      'SELECT id FROM exams WHERE id = ?',
      [exam_id]
    );

    if ((examCheck as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [exam_id, question_text, option_a, option_b, option_c, option_d, correct_option]
    );

    res.status(201).json({
      success: true,
      message: 'Question added successfully',
      data: {
        question_id: (result as any).insertId,
        exam_id
      }
    });
  } catch (error) {
    console.error('Error adding question:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add question'
    });
  }
};

// Get questions for exam (admin view - with correct answers)
export const getExamQuestions = async (req: Request, res: Response) => {
  try {
    const { exam_id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM questions WHERE exam_id = ? ORDER BY id',
      [exam_id]
    );

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch questions'
    });
  }
};

// Get questions for user exam (without correct answers)
export const getExamQuestionsForUser = async (req: Request, res: Response) => {
  try {
    const { exam_id } = req.params;

    const [rows] = await pool.execute(
      'SELECT id, question_text, option_a, option_b, option_c, option_d FROM questions WHERE exam_id = ? ORDER BY id',
      [exam_id]
    );

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch questions'
    });
  }
};

// Update question (admin only)
export const updateQuestion = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { question_text, option_a, option_b, option_c, option_d, correct_option } = req.body;

    if (correct_option && !['A', 'B', 'C', 'D'].includes(correct_option)) {
      return res.status(400).json({
        success: false,
        message: 'Correct option must be A, B, C, or D'
      });
    }

    const [result] = await pool.execute(
      'UPDATE questions SET question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_option = ? WHERE id = ?',
      [question_text, option_a, option_b, option_c, option_d, correct_option, id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    res.json({
      success: true,
      message: 'Question updated successfully'
    });
  } catch (error) {
    console.error('Error updating question:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update question'
    });
  }
};

// Delete question (admin only)
export const deleteQuestion = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM questions WHERE id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    res.json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete question'
    });
  }
};