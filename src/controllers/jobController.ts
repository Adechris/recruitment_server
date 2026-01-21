import { Request, Response } from 'express';
import { pool } from '../config/database';

// Get all job positions (public)
export const getAllJobs = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        jp.id, jp.title, jp.description, jp.created_at,
        d.name as department_name, d.id as department_id
      FROM job_positions jp
      JOIN departments d ON jp.department_id = d.id
      ORDER BY jp.created_at DESC
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job positions'
    });
  }
};

// Get job by ID
export const getJobById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(`
      SELECT 
        jp.id, jp.title, jp.description, jp.created_at,
        d.name as department_name, d.id as department_id
      FROM job_positions jp
      JOIN departments d ON jp.department_id = d.id
      WHERE jp.id = ?
    `, [id]);

    const job = (rows as any[])[0];
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job position not found'
      });
    }

    res.json({
      success: true,
      data: job
    });
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job position'
    });
  }
};

// Create job position (admin only)
export const createJob = async (req: Request, res: Response) => {
  try {
    const { title, description, department_id } = req.body;

    if (!title || !department_id) {
      return res.status(400).json({
        success: false,
        message: 'Title and department are required'
      });
    }

    // Verify department exists
    const [deptCheck] = await pool.execute(
      'SELECT id FROM departments WHERE id = ?',
      [department_id]
    );

    if ((deptCheck as any[]).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID'
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO job_positions (title, description, department_id) VALUES (?, ?, ?)',
      [title, description || null, department_id]
    );

    const jobId = (result as any).insertId;

    res.status(201).json({
      success: true,
      message: 'Job position created successfully',
      data: {
        id: jobId,
        title,
        description,
        department_id
      }
    });
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create job position'
    });
  }
};

// Update job position (admin only)
export const updateJob = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, department_id } = req.body;

    // Check if job exists
    const [existing] = await pool.execute(
      'SELECT id FROM job_positions WHERE id = ?',
      [id]
    );

    if ((existing as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job position not found'
      });
    }

    // Verify department if provided
    if (department_id) {
      const [deptCheck] = await pool.execute(
        'SELECT id FROM departments WHERE id = ?',
        [department_id]
      );

      if ((deptCheck as any[]).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department ID'
        });
      }
    }

    await pool.execute(
      'UPDATE job_positions SET title = ?, description = ?, department_id = ? WHERE id = ?',
      [title, description || null, department_id, id]
    );

    res.json({
      success: true,
      message: 'Job position updated successfully'
    });
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update job position'
    });
  }
};

// Delete job position (admin only)
export const deleteJob = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM job_positions WHERE id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job position not found'
      });
    }

    res.json({
      success: true,
      message: 'Job position deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete job position'
    });
  }
};