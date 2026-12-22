import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from './constants.js';

export function sanitizeFileName(rawName) {
  return String(rawName || 'attachment')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
}

export function getExtension(fileName) {
  const parts = String(fileName || '').split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

/**
 * Inspects file magic bytes to prevent spoofed MIME types or disguised executables.
 */
export function hasValidMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;

  if (mimeType === 'image/jpeg') {
    // JPEG starts with FF D8 FF
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    // PNG starts with 89 50 4E 47 0D 0A 1A 0A
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'application/pdf') {
    // PDF starts with %PDF
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }

  return false;
}

export function validateUploadedFile(file) {
  const ext = getExtension(file.originalname);
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
    return 'Unsupported file type. Only JPG, JPEG, PNG, and PDF files are allowed.';
  }
  if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
    return 'Unsupported file extension. Only .jpg, .jpeg, .png, and .pdf are allowed.';
  }
  if (!file.size || file.size <= 0) {
    return 'Uploaded file cannot be empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File exceeds the 5 MB maximum file size.';
  }
  if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
    return `File "${file.originalname}" contents do not match its declared ${file.mimetype} format.`;
  }
  return null;
}
