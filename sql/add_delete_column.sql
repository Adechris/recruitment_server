-- Add soft delete column to applications table
ALTER TABLE applications ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;

-- Add index for better performance on deleted_at queries
CREATE INDEX idx_applications_deleted_at ON applications(deleted_at);