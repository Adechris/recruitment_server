import { pool } from '../config/database';

async function checkFilePaths() {
  try {
    console.log('Checking file paths in submissions table...');

    const [rows] = await pool.execute(`
      SELECT id, application_id, resume_pdf_path, cover_letter_file_path, certificates_path 
      FROM submissions 
      WHERE resume_pdf_path IS NOT NULL 
      OR cover_letter_file_path IS NOT NULL 
      OR certificates_path IS NOT NULL
      LIMIT 5
    `);

    console.log('File paths in database:');
    console.table(rows);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkFilePaths();