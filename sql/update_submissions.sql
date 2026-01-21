-- Update submissions table to match our new application structure
USE recruitment_system;

-- Add new columns and modify existing ones
ALTER TABLE submissions 
ADD COLUMN cover_letter TEXT AFTER skills,
ADD COLUMN cover_letter_file_path VARCHAR(500) AFTER resume_pdf_path,
ADD COLUMN certificates_path VARCHAR(500) AFTER cover_letter_file_path;

-- Update file path column names to match our new structure
-- Note: We'll keep the existing columns for backward compatibility
-- but our new code will use the new column names

-- If you want to completely restructure (optional - run this if you want clean slate):
-- DROP TABLE IF EXISTS submissions;
-- CREATE TABLE submissions (
--     id INT PRIMARY KEY AUTO_INCREMENT,
--     application_id INT NOT NULL,
--     
--     -- Personal Info (simplified)
--     phone VARCHAR(20) NOT NULL,
--     address TEXT,
--     experience_years VARCHAR(20), -- e.g., "0-1", "1-3", "3-5", etc.
--     
--     -- Education & Skills (simplified)
--     education TEXT, -- Combined education background
--     skills TEXT,
--     cover_letter TEXT,
--     
--     -- File Uploads (new structure)
--     resume_pdf_path VARCHAR(500),
--     cover_letter_file_path VARCHAR(500),
--     certificates_path VARCHAR(500),
--     
--     -- Review Process
--     status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
--     admin_comment TEXT,
--     reviewed_by INT,
--     reviewed_at TIMESTAMP NULL,
--     
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--     
--     FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
--     FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
-- );