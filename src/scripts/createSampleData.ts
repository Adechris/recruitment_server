import { pool } from '../config/database';

const createSampleData = async () => {
  try {
    console.log('Creating sample departments...');
    
    const departments = [
      'Engineering',
      'Product Management',
      'Design',
      'Marketing',
      'Sales',
      'Human Resources',
      'Finance'
    ];

    for (const dept of departments) {
      try {
        await pool.execute(
          'INSERT INTO departments (name) VALUES (?)',
          [dept]
        );
        console.log(`✅ Created department: ${dept}`);
      } catch (error: any) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`⚠️  Department already exists: ${dept}`);
        } else {
          console.error(`❌ Error creating department ${dept}:`, error);
        }
      }
    }

    console.log('✅ Sample data creation completed!');
  } catch (error) {
    console.error('❌ Error creating sample data:', error);
  } finally {
    process.exit(0);
  }
};

createSampleData();