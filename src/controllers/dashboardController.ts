// import { Request, Response } from 'express';
// import { pool } from '../config/database';

// // Get dashboard statistics
// export const getDashboardStats = async (req: Request, res: Response) => {
//   try {
//     // Get total applications
//     const [totalApps] = await pool.execute('SELECT COUNT(*) as count FROM applications');
//     const totalApplications = (totalApps as any[])[0].count;

//     // Get active jobs
//     const [activeJobs] = await pool.execute('SELECT COUNT(*) as count FROM job_positions');
//     const totalJobs = (activeJobs as any[])[0].count;

//     // Get total candidates (unique users who applied)
//     const [candidates] = await pool.execute('SELECT COUNT(DISTINCT user_id) as count FROM applications');
//     const totalCandidates = (candidates as any[])[0].count;

//     // Get hired this month
//     const [hired] = await pool.execute(`
//       SELECT COUNT(*) as count FROM applications 
//       WHERE status = 'hired' AND MONTH(applied_at) = MONTH(CURRENT_DATE()) AND YEAR(applied_at) = YEAR(CURRENT_DATE())
//     `);
//     const hiredThisMonth = (hired as any[])[0].count;

//     // Get applications by status for breakdown
//     const [statusBreakdown] = await pool.execute(`
//       SELECT status, COUNT(*) as count FROM applications GROUP BY status
//     `);

//     // Get recent activity (applications from last 7 days)
//     const [recentActivity] = await pool.execute(`
//       SELECT COUNT(*) as count FROM applications 
//       WHERE applied_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
//     `);
//     const recentApps = (recentActivity as any[])[0].count;

//     // Calculate growth percentage (comparing to previous period)
//     const [previousPeriod] = await pool.execute(`
//       SELECT COUNT(*) as count FROM applications 
//       WHERE applied_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY) 
//       AND applied_at < DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
//     `);
//     const previousApps = (previousPeriod as any[])[0].count;
//     const growthPercentage = previousApps > 0 ? Math.round(((recentApps - previousApps) / previousApps) * 100) : 0;

//     res.json({
//       success: true,
//       data: {
//         totalApplications,
//         totalJobs,
//         totalCandidates,
//         hiredThisMonth,
//         statusBreakdown,
//         recentApplications: recentApps,
//         growthPercentage
//       }
//     });
//   } catch (error) {
//     console.error('Error fetching dashboard stats:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to fetch dashboard statistics'
//     });
//   }
// };

// // Get recent applications
// export const getRecentApplications = async (req: Request, res: Response) => {
//   try {
//     const { limit = 5 } = req.query;

//     const [rows] = await pool.execute(`
//       SELECT 
//         a.id, a.status, a.applied_at,
//         u.firstname, u.lastname, u.email,
//         jp.title as job_title,
//         d.name as department_name
//       FROM applications a
//       JOIN users u ON a.user_id = u.id
//       JOIN job_positions jp ON a.job_position_id = jp.id
//       JOIN departments d ON jp.department_id = d.id
//       ORDER BY a.applied_at DESC
//       LIMIT ?
//     `, [Number(limit)]);

//     res.json({
//       success: true,
//       data: rows
//     });
//   } catch (error) {
//     console.error('Error fetching recent applications:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to fetch recent applications'
//     });
//   }
// };


import { Request, Response } from 'express';
import { pool } from '../config/database';

// Get dashboard statistics
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Get total applications
    const [totalApps] = await pool.execute('SELECT COUNT(*) as count FROM applications');
    const totalApplications = (totalApps as any[])[0].count;

    // Get active jobs
    const [activeJobs] = await pool.execute('SELECT COUNT(*) as count FROM job_positions');
    const totalJobs = (activeJobs as any[])[0].count;

    // Get total candidates (unique users who applied)
    const [candidates] = await pool.execute('SELECT COUNT(DISTINCT user_id) as count FROM applications');
    const totalCandidates = (candidates as any[])[0].count;

    // Get hired this month
    const [hired] = await pool.execute(`
      SELECT COUNT(*) as count FROM applications 
      WHERE status = 'hired' AND MONTH(applied_at) = MONTH(CURRENT_DATE()) AND YEAR(applied_at) = YEAR(CURRENT_DATE())
    `);
    const hiredThisMonth = (hired as any[])[0].count;

    // Get applications by status for breakdown
    const [statusBreakdown] = await pool.execute(`
      SELECT status, COUNT(*) as count FROM applications GROUP BY status
    `);

    // Get recent activity (applications from last 7 days)
    const [recentActivity] = await pool.execute(`
      SELECT COUNT(*) as count FROM applications 
      WHERE applied_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
    `);
    const recentApps = (recentActivity as any[])[0].count;

    // Calculate growth percentage (comparing to previous period)
    const [previousPeriod] = await pool.execute(`
      SELECT COUNT(*) as count FROM applications 
      WHERE applied_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY) 
      AND applied_at < DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
    `);
    const previousApps = (previousPeriod as any[])[0].count;
    const growthPercentage = previousApps > 0 ? Math.round(((recentApps - previousApps) / previousApps) * 100) : 0;

    res.json({
      success: true,
      data: {
        totalApplications,
        totalJobs,
        totalCandidates,
        hiredThisMonth,
        statusBreakdown,
        recentApplications: recentApps,
        growthPercentage
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

// Get recent applications
 // Get recent applications
export const getRecentApplications = async (req: Request, res: Response) => {
  try {
    const limitStr = req.query.limit?.toString() || '5'; // Ensure it's a string, default to '5'
    const limitNum = Math.max(1, Math.floor(Number(limitStr))); // Validate as number for safety (e.g., prevent non-numeric or invalid values)
    
    // Pass limit as STRING to avoid DOUBLE type binding issue with mysql2/MySQL 8.0.22+
    // MySQL will coerce string to INT for LIMIT
    const [rows] = await pool.execute(`
      SELECT 
        a.id, a.status, a.applied_at,
        u.firstname, u.lastname, u.email,
        jp.title as job_title,
        d.name as department_name
      FROM applications a
      JOIN users u ON a.user_id = u.id
      JOIN job_positions jp ON a.job_position_id = jp.id
      JOIN departments d ON jp.department_id = d.id
      ORDER BY a.applied_at DESC
      LIMIT ?
    `, [limitStr]); // Pass as string (e.g., '4')

    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching recent applications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent applications'
    });
  }
};