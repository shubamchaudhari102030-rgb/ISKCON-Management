import fs from 'node:fs';
import { verifyAttachmentToken } from '../middleware/authMiddleware.js';
import { User } from '../models/User.js';
import {
  addAttachmentsToReport,
  createReport,
  getAttachmentSignedAccessUrl,
  getAuthorizedAttachment,
  getDepartmentAssignedQueue,
  getMyReports,
  getReportDetailsForViewer,
} from '../services/reportService.js';
import { resolveLocalVaultPath } from '../services/storageService.js';
import { ApiError } from '../utils/ApiError.js';

export async function submitNewReport(req, res) {
  const report = await createReport(req.user._id, req.validatedBody);
  res.status(201).json({ report });
}

export async function uploadReportAttachments(req, res) {
  const attachments = await addAttachmentsToReport(
    req.params.id,
    req.user._id,
    req.files || []
  );
  res.status(201).json({ attachments });
}

export async function listMyReports(req, res) {
  const result = await getMyReports(req.user._id, req.validatedQuery);
  res.status(200).json(result);
}

export async function listDepartmentQueue(req, res) {
  const reports = await getDepartmentAssignedQueue(req.user);
  res.status(200).json({ reports });
}

export async function getReportById(req, res) {
  const result = await getReportDetailsForViewer(req.params.id, req.user);
  res.status(200).json(result);
}

export async function getAttachmentSignedUrl(req, res) {
  const result = await getAttachmentSignedAccessUrl(
    req.params.id,
    req.params.attachmentId,
    req.user
  );
  res.status(200).json(result);
}

export async function downloadPrivateAttachment(req, res) {
  let viewer = req.user;

  if (!viewer) {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    if (!token) {
      throw new ApiError(401, 'Attachment access token required.');
    }
    const decoded = verifyAttachmentToken(token);
    if (
      decoded.attachmentId !== req.params.attachmentId ||
      decoded.reportId !== req.params.id
    ) {
      throw new ApiError(403, 'Attachment token mismatch.');
    }
    viewer = await User.findById(decoded.userId);
    if (!viewer || !viewer.isActive) {
      throw new ApiError(403, 'User is unauthorized or inactive.');
    }
  }

  const attachment = await getAuthorizedAttachment(
    req.params.id,
    req.params.attachmentId,
    viewer
  );

  if (attachment.storageProvider !== 'local') {
    throw new ApiError(400, 'Use signed Cloudinary URL for remote attachments.');
  }

  const filePath = resolveLocalVaultPath(attachment.storageKey);
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, 'Attachment file missing from storage.');
  }

  res.setHeader('Content-Type', attachment.fileType);
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${attachment.fileName.replace(/["\r\n]/g, '')}"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  fs.createReadStream(filePath).pipe(res);
}
