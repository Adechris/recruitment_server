import { pool } from '../config/database';
import { hashPassword } from '../utils/auth';

const createDefaultAdmin = async () => {
  try {
    const email = 'admin@recruitment.com';
    const password = 'admin123';
    const hashedPassword = await hashPassword(password);

    // Check if admin already exists
    const [existing] = await pool.execute(
      'SELECT id FROM admins WHERE email = ?',
      [email]
    );

    if ((existing as any[]).length > 0) {
      console.log('❌ Admin already exists');
      return;
    }

    // Create admin
    await pool.execute(
      'INSERT INTO admins (firstname, lastname, email, password, role) VALUES (?, ?, ?, ?, ?)',
      ['Admin', 'User', email, hashedPassword, 'superadmin']
    );

    console.log('✅ Default admin created successfully');
    console.log('📧 Email: admin@recruitment.com');
    console.log('🔑 Password: admin123');
  } catch (error) {
    console.error('❌ Error creating admin:', error);
  } finally {
    process.exit(0);
  }
};

createDefaultAdmin();