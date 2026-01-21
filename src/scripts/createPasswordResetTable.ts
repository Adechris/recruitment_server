import { pool } from '../config/database';

const createPasswordResetTable = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id INT PRIMARY KEY AUTO_INCREMENT,
        email VARCHAR(255) NOT NULL,
        token VARCHAR(10) NOT NULL,
        user_type ENUM('user', 'admin') NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_email_usertype (email, user_type)
      )
    `);
    
    console.log('Password resets table created successfully in MariaDB');
    process.exit(0);
  } catch (error) {
    console.error('Error creating password resets table:', error);
    process.exit(1);
  }
};

createPasswordResetTable();