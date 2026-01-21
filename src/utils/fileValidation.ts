import path from 'path';

export const validateFileType = (filename: string, allowedTypes: string[]): boolean => {
  const ext = path.extname(filename).toLowerCase();
  return allowedTypes.includes(ext);
};

export const validateFileSize = (size: number, maxSizeMB: number): boolean => {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return size <= maxSizeBytes;
};

export const getFileType = (filename: string): string => {
  const ext = path.extname(filename).toLowerCase();
  
  const imageTypes = ['.jpg', '.jpeg', '.png', '.gif'];
  const documentTypes = ['.pdf', '.doc', '.docx'];
  
  if (imageTypes.includes(ext)) return 'image';
  if (documentTypes.includes(ext)) return 'document';
  return 'unknown';
};

export const sanitizeFilename = (filename: string): string => {
  return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
};