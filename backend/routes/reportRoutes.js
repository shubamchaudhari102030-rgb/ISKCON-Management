import { Router } from 'express';
import {
  downloadPrivateAttachment,
  getAttachmentSignedUrl,
  getReportById,
  listDepartmentQueue,
  listMyReports,
  submitNewReport,
  uploadReportAttachments,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { reportSubmissionLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadAttachmentsMiddleware } from '../middleware/uploadMiddleware.js';
import {
  validateBody,
  validateObjectIdParam,
  validateQuery,
} from '../middleware/validateMiddleware.js';
import { createReportSchema, myReportsQuerySchema } from '../utils/validators.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  reportSubmissionLimiter,
  validateBody(createReportSchema),
  submitNewReport
);

router.get('/my', requireAuth, validateQuery(myReportsQuerySchema), listMyReports);
router.get('/department-queue', requireAuth, listDepartmentQueue);

router.get('/:id', requireAuth, validateObjectIdParam('id'), getReportById);

router.post(
  '/:id/attachments',
  requireAuth,
  validateObjectIdParam('id'),
  uploadAttachmentsMiddleware,
  uploadReportAttachments
);

router.get(
  '/:id/attachments/:attachmentId/signed-url',
  requireAuth,
  validateObjectIdParam('id'),
  validateObjectIdParam('attachmentId'),
  getAttachmentSignedUrl
);

// Supports verified attachment-scoped HMAC token (for inline img/pdf) or Bearer header
router.get(
  '/:id/attachments/:attachmentId/download',
  validateObjectIdParam('id'),
  validateObjectIdParam('attachmentId'),
  (req, res, next) => {
    if (req.headers.authorization?.startsWith('Bearer ')) {
      return requireAuth(req, res, next);
    }
    return next();
  },
  downloadPrivateAttachment
);

export default router;
