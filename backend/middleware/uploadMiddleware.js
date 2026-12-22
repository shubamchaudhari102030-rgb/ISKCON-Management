import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENTS_PER_REPORT,
  MAX_FILE_SIZE_BYTES,
} from '../utils/constants.js';
import { getExtension } from '../utils/fileValidation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_ATTACHMENTS_PER_REPORT,
  },
  fileFilter: (_req, file, cb) => {
    const ext = getExtension(file.originalname);
    if (
      !ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype) ||
      !ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)
    ) {
      cb(
        new ApiError(
          400,
          `Unsupported file "${file.originalname}". Only JPG, JPEG, PNG, and PDF files are allowed.`,
          'UNSUPPORTED_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const uploadAttachmentsMiddleware = upload.array(
  'attachments',
  MAX_ATTACHMENTS_PER_REPORT
);
