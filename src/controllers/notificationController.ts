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

// Create notification
export const createNotification = async (
  userId: number | null,
  adminId: number | null,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info',
  category: 'application' | 'exam' | 'interview' | 'system' | 'general' = 'general'
) => {
  try {
    await pool.execute(
      'INSERT INTO notifications (user_id, admin_id, title, message, type, category) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, adminId, title, message, type, category]
    );
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

// Get user notifications
export const getUserNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { limit = 20, offset = 0 } = req.query;

    const [rows] = await pool.execute(`
      SELECT id, title, message, type, category, is_read, created_at
      FROM notifications 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `, [userId, Number(limit), Number(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total, COUNT(CASE WHEN is_read = FALSE THEN 1 END) as unread FROM notifications WHERE user_id = ?',
      [userId]
    );

    res.json({
      success: true,
      data: {
        notifications: rows,
        total: (countResult as any[])[0].total,
        unread: (countResult as any[])[0].unread
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
};

// Get admin notifications
export const getAdminNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const adminId = req.user!.id;
    const { limit = 20, offset = 0 } = req.query;

    const [rows] = await pool.execute(`
      SELECT id, title, message, type, category, is_read, created_at
      FROM notifications 
      WHERE admin_id = ? 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `, [adminId, Number(limit), Number(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total, COUNT(CASE WHEN is_read = FALSE THEN 1 END) as unread FROM notifications WHERE admin_id = ?',
      [adminId]
    );

    res.json({
      success: true,
      data: {
        notifications: rows,
        total: (countResult as any[])[0].total,
        unread: (countResult as any[])[0].unread
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
};

// Mark notification as read
export const markAsRead = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userType = req.user!.type;

    const whereClause = userType === 'admin' ? 'admin_id = ?' : 'user_id = ?';
    
    const [result] = await pool.execute(
      `UPDATE notifications SET is_read = TRUE WHERE id = ? AND ${whereClause}`,
      [id, userId]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read'
    });
  }
};

// Mark all notifications as read
export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userType = req.user!.type;

    const whereClause = userType === 'admin' ? 'admin_id = ?' : 'user_id = ?';
    
    await pool.execute(
      `UPDATE notifications SET is_read = TRUE WHERE ${whereClause}`,
      [userId]
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read'
    });
  }
};

// Delete notification
export const deleteNotification = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userType = req.user!.type;

    const whereClause = userType === 'admin' ? 'admin_id = ?' : 'user_id = ?';
    
    const [result] = await pool.execute(
      `DELETE FROM notifications WHERE id = ? AND ${whereClause}`,
      [id, userId]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification'
    });
  }
};










