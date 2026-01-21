import { pool } from '../config/database';

async function updateDatabase() {
  try {
    console.log('Updating database schema...');

    // Check if columns already exist
    const [columns] = await pool.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'recruitment_system' 
      AND TABLE_NAME = 'submissions'
    `);

    const existingColumns = (columns as any[]).map(col => col.COLUMN_NAME);
    
    // Add cover_letter column if it doesn't exist
    if (!existingColumns.includes('cover_letter')) {
      await pool.execute(`
        ALTER TABLE submissions 
        ADD COLUMN cover_letter TEXT AFTER skills
      `);
      console.log('✅ Added cover_letter column');
    }

    // Add cover_letter_file_path column if it doesn't exist
    if (!existingColumns.includes('cover_letter_file_path')) {
      await pool.execute(`
        ALTER TABLE submissions 
        ADD COLUMN cover_letter_file_path VARCHAR(500) AFTER resume_pdf_path
      `);
      console.log('✅ Added cover_letter_file_path column');
    }

    // Add certificates_path column if it doesn't exist
    if (!existingColumns.includes('certificates_path')) {
      await pool.execute(`
        ALTER TABLE submissions 
        ADD COLUMN certificates_path VARCHAR(500) AFTER cover_letter_file_path
      `);
      console.log('✅ Added certificates_path column');
    }

    console.log('✅ Database update completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database update failed:', error);
    process.exit(1);
  }
}

updateDatabase();