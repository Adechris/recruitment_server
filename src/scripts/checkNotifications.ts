import { pool } from '../config/database';

async function checkNotificationsTable() {
  try {
    console.log('Checking notifications table...');

    // Check if table exists
    const [tables] = await pool.execute(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = 'recruitment_system' 
      AND TABLE_NAME = 'notifications'
    `);

    if ((tables as any[]).length > 0) {
      console.log('✅ Notifications table exists');
      
      // Show table structure
      const [columns] = await pool.execute(`
        DESCRIBE notifications
      `);
      
      console.log('Table structure:');
      console.table(columns);
      
      // Show count
      const [count] = await pool.execute('SELECT COUNT(*) as count FROM notifications');
      console.log(`Records in table: ${(count as any[])[0].count}`);
      
    } else {
      console.log('❌ Notifications table does not exist');
      console.log('Creating notifications table...');
      
      await pool.execute(`
        CREATE TABLE notifications (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NULL,
          admin_id INT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          type ENUM('info', 'success', 'warning', 'error') DEFAULT 'info',
          category ENUM('application', 'exam', 'interview', 'system', 'general') DEFAULT 'general',
          is_read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE,
          INDEX idx_user_id (user_id),
          INDEX idx_admin_id (admin_id),
          INDEX idx_is_read (is_read),
          INDEX idx_created_at (created_at)
        )
      `);
      
      console.log('✅ Notifications table created successfully!');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkNotificationsTable();