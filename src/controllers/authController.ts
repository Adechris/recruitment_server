import { Request, Response } from 'express';
import { pool } from '../config/database';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';

// User Registration
export const registerUser = async (req: Request, res: Response) => {
  try {
    const { firstname, lastname, email, password, department_id } = req.body;

    if (!firstname || !lastname || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check if user already exists
    const [existingUser] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if ((existingUser as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const [result] = await pool.execute(
      'INSERT INTO users (firstname, lastname, email, password, department_id) VALUES (?, ?, ?, ?, ?)',
      [firstname, lastname, email, hashedPassword, department_id || null]
    );

    const userId = (result as any).insertId;

    // Generate token
    const token = generateToken({
      id: userId,
      email,
      type: 'user'
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: userId,
          firstname,
          lastname,
          email,
          department_id
        },
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

// User Login
export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user
    const [users] = await pool.execute(
      'SELECT id, firstname, lastname, email, password, department_id FROM users WHERE email = ?',
      [email]
    );

    const user = (users as any[])[0];
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      type: 'user'
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
          department_id: user.department_id
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
};

// Admin Registration
export const registerAdmin = async (req: Request, res: Response) => {
  try {
    const { firstname, lastname, email, password, role } = req.body;
    
    // console.log('Admin registration request:', { firstname, lastname, email, password: password ? '[HIDDEN]' : undefined, role });

    if (!firstname || !lastname || !email || !password) {
      console.log('Missing fields:', { firstname: !!firstname, lastname: !!lastname, email: !!email, password: !!password });
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check if admin already exists
    const [existingAdmin] = await pool.execute(
      'SELECT id FROM admins WHERE email = ?',
      [email]
    );

    if ((existingAdmin as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Admin already exists with this email'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create admin
    const [result] = await pool.execute(
      'INSERT INTO admins (firstname, lastname, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [firstname, lastname, email, hashedPassword, role || 'admin']
    );

    const adminId = (result as any).insertId;

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      data: {
        admin: {
          id: adminId,
          firstname,
          lastname,
          email,
          role: role || 'admin'
        }
      }
    });
  } catch (error) {
    console.error('Admin registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

// Admin Login
export const loginAdmin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find admin
    const [admins] = await pool.execute(
      'SELECT id, firstname, lastname, email, password, role FROM admins WHERE email = ?',
      [email]
    );

    const admin = (admins as any[])[0];
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password
    const isValidPassword = await comparePassword(password, admin.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken({
      id: admin.id,
      email: admin.email,
      type: 'admin',
      role: admin.role
    });

    res.json({
      success: true,
      message: 'Admin login successful',
      data: {
        admin: {
          id: admin.id,
          firstname: admin.firstname,
          lastname: admin.lastname,
          email: admin.email,
          role: admin.role
        },
        token
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
};

// Update User Profile
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { firstname, lastname, email, department_id } = req.body;

    if (!firstname || !lastname || !email) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, and email are required'
      });
    }

    // Check if email is already taken by another user
    const [existingUser] = await pool.execute(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [email, userId]
    );

    if ((existingUser as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email is already taken by another user'
      });
    }

    // Update user profile
    await pool.execute(
      'UPDATE users SET firstname = ?, lastname = ?, email = ?, department_id = ? WHERE id = ?',
      [firstname, lastname, email, department_id || null, userId]
    );

    // Get updated user data
    const [users] = await pool.execute(
      'SELECT id, firstname, lastname, email, department_id FROM users WHERE id = ?',
      [userId]
    );

    const user = (users as any[])[0];

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// Change Password
export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get current user password
    const [users] = await pool.execute(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    const user = (users as any[])[0];
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedNewPassword, userId]
    );

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
};

// Forgot Password
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email, userType } = req.body;

    if (!email || !userType) {
      return res.status(400).json({
        success: false,
        message: 'Email and user type are required'
      });
    }

    const table = userType === 'admin' ? 'admins' : 'users';
    const [users] = await pool.execute(
      `SELECT id, email FROM ${table} WHERE email = ?`,
      [email]
    );

    if ((users as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate reset token (simple 6-digit code)
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Store reset token
    await pool.execute(
      'INSERT INTO password_resets (email, token, user_type, expires_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE token = ?, expires_at = ?',
      [email, resetToken, userType, expiresAt, resetToken, expiresAt]
    );

    // Send email
    try {
      const { sendPasswordResetEmail } = await import('../config/email');
      const emailSent = await sendPasswordResetEmail(email, resetToken, userType);
      console.log('Email sending result:', emailSent);

      if (!emailSent) {
        console.log('Email sending returned false');
        return res.status(500).json({
          success: false,
          message: 'Failed to send reset email. Please try again.'
        });
      }

      console.log('About to send success response');
      res.json({
        success: true,
        message: 'Password reset code has been sent to your email address'
      });
    } catch (emailError) {
      console.error('Email import/sending error:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Failed to send reset email. Please try again.'
      });
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process forgot password request'
    });
  }
};

// Reset Password
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { email, token, newPassword, userType } = req.body;

    if (!email || !token || !newPassword || !userType) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Verify reset token
    const [resetRows] = await pool.execute(
      'SELECT * FROM password_resets WHERE email = ? AND token = ? AND user_type = ? AND expires_at > NOW()',
      [email, token, userType]
    );

    if ((resetRows as any[]).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    const table = userType === 'admin' ? 'admins' : 'users';
    await pool.execute(
      `UPDATE ${table} SET password = ? WHERE email = ?`,
      [hashedPassword, email]
    );

    // Delete used reset token
    await pool.execute(
      'DELETE FROM password_resets WHERE email = ? AND user_type = ?',
      [email, userType]
    );

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password'
    });
  }
};

// Get Admin Profile
export const getAdminProfile = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.id;

    const [admins] = await pool.execute(
      'SELECT id, firstname, lastname, email, role FROM admins WHERE id = ?',
      [adminId]
    );

    const admin = (admins as any[])[0];
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    res.json({
      success: true,
      data: admin
    });
  } catch (error) {
    console.error('Get admin profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile'
    });
  }
};

// Update Admin Profile
export const updateAdminProfile = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.id;
    const { firstname, lastname, email } = req.body;

    if (!firstname || !lastname || !email) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, and email are required'
      });
    }

    // Check if email is already taken by another admin
    const [existingAdmin] = await pool.execute(
      'SELECT id FROM admins WHERE email = ? AND id != ?',
      [email, adminId]
    );

    if ((existingAdmin as any[]).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email is already taken by another admin'
      });
    }

    // Update admin profile
    await pool.execute(
      'UPDATE admins SET firstname = ?, lastname = ?, email = ? WHERE id = ?',
      [firstname, lastname, email, adminId]
    );

    // Get updated admin data
    const [admins] = await pool.execute(
      'SELECT id, firstname, lastname, email, role FROM admins WHERE id = ?',
      [adminId]
    );

    const admin = (admins as any[])[0];

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: admin
    });
  } catch (error) {
    console.error('Admin profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// Change Admin Password
export const changeAdminPassword = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get current admin password
    const [admins] = await pool.execute(
      'SELECT password FROM admins WHERE id = ?',
      [adminId]
    );

    const admin = (admins as any[])[0];
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, admin.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await pool.execute(
      'UPDATE admins SET password = ? WHERE id = ?',
      [hashedNewPassword, adminId]
    );

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Admin password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
};