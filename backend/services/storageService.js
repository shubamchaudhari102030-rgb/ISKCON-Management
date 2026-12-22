import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { signAttachmentToken } from '../middleware/authMiddleware.js';
import { ApiError } from '../utils/ApiError.js';
import { getExtension } from '../utils/fileValidation.js';

const LOCAL_VAULT_ROOT = path.resolve(process.cwd(), 'private_uploads');

async function uploadToCloudinary(file, userId, reportId) {
  const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
  const ext = getExtension(file.originalname);
  const publicId = `iskcon-voice/reports/${userId}/${reportId}/${crypto.randomUUID()}${
    resourceType === 'raw' ? `.${ext}` : ''
  }`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: resourceType,
        type: 'authenticated',
        overwrite: false,
      },
      (err, result) => {
        if (err || !result) {
          reject(
            new ApiError(502, 'Failed to upload file to private Cloudinary storage.')
          );
          return;
        }
        resolve({
          storageProvider: 'cloudinary',
          storageKey: `${resourceType}:${result.public_id}`,
        });
      }
    );
    stream.end(file.buffer);
  });
}

async function uploadToLocalVault(file, userId, reportId) {
  const ext = getExtension(file.originalname);
  const relativeKey = path.join(
    String(userId),
    String(reportId),
    `${crypto.randomUUID()}.${ext}`
  );
  const targetPath = path.resolve(LOCAL_VAULT_ROOT, relativeKey);

  if (!targetPath.startsWith(LOCAL_VAULT_ROOT + path.sep)) {
    throw new ApiError(400, 'Invalid storage path.');
  }

  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, file.buffer);

  return {
    storageProvider: 'local',
    storageKey: relativeKey.replace(/\\/g, '/'),
  };
}

export async function uploadPrivateAttachment(file, userId, reportId) {
  if (isCloudinaryConfigured) {
    return uploadToCloudinary(file, userId, reportId);
  }
  return uploadToLocalVault(file, userId, reportId);
}

export async function deleteStoredAttachment(storageProvider, storageKey) {
  if (!storageKey) return;
  try {
    if (storageProvider === 'cloudinary' && isCloudinaryConfigured) {
      const [resourceType, ...rest] = storageKey.split(':');
      const publicId = rest.join(':');
      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType || 'image',
        type: 'authenticated',
      });
    } else if (storageProvider === 'local') {
      const targetPath = path.resolve(LOCAL_VAULT_ROOT, storageKey);
      if (targetPath.startsWith(LOCAL_VAULT_ROOT + path.sep)) {
        await fs.unlink(targetPath).catch(() => {});
      }
    }
  } catch {
    // best-effort cleanup
  }
}

export function generateSignedAttachmentUrl(attachment, viewerId) {
  if (attachment.storageProvider === 'cloudinary' && isCloudinaryConfigured) {
    const [resourceType, ...rest] = attachment.storageKey.split(':');
    const publicId = rest.join(':');
    const expiresAt = Math.floor(Date.now() / 1000) + 120;
    const ext = getExtension(attachment.fileName);

    if (resourceType === 'raw') {
      return cloudinary.utils.private_download_url(publicId, ext, {
        resource_type: 'raw',
        type: 'authenticated',
        expires_at: expiresAt,
      });
    }

    return cloudinary.url(publicId, {
      resource_type: resourceType || 'image',
      type: 'authenticated',
      sign_url: true,
      secure: true,
      expires_at: expiresAt,
    });
  }

  const token = signAttachmentToken({
    attachmentId: attachment._id,
    reportId: attachment.report,
    userId: viewerId,
  });

  return `${env.backendUrl}/api/reports/${attachment.report}/attachments/${attachment._id}/download?token=${encodeURIComponent(token)}`;
}

export function resolveLocalVaultPath(storageKey) {
  const targetPath = path.resolve(LOCAL_VAULT_ROOT, storageKey);
  if (!targetPath.startsWith(LOCAL_VAULT_ROOT + path.sep)) {
    throw new ApiError(400, 'Invalid attachment storage path.');
  }
  return targetPath;
}
