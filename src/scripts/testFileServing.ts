import { pool } from '../config/database';
import fs from 'fs';
import path from 'path';

async function testFileServing() {
  try {
    console.log('Testing file serving...');

    // Get a sample file path from database
    const [rows] = await pool.execute(`
      SELECT resume_pdf_path FROM submissions 
      WHERE resume_pdf_path IS NOT NULL 
      LIMIT 1
    `);

    if ((rows as any[]).length === 0) {
      console.log('No files found in database');
      return;
    }

    const filePath = (rows as any[])[0].resume_pdf_path;
    console.log('Database file path:', filePath);

    // Check if file exists
    const fileExists = fs.existsSync(filePath);
    console.log('File exists:', fileExists);

    if (fileExists) {
      // Extract relative path
      const relativePath = filePath.split('uploads')[1]?.replace(/\\/g, '/');
      console.log('Relative path:', relativePath);
      console.log('URL should be: http://localhost:3000/uploads' + relativePath);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testFileServing();