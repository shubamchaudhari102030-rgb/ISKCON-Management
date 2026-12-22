import mongoose from 'mongoose';
import { MAX_FILE_SIZE_BYTES } from '../utils/constants.js';

const reportAttachmentSchema = new mongoose.Schema(
  {
    report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    storageProvider: {
      type: String,
      enum: ['cloudinary', 'local'],
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
      maxlength: 500,
    },
    fileType: {
      type: String,
      enum: ['image/jpeg', 'image/png', 'application/pdf'],
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_FILE_SIZE_BYTES,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret.storageKey;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const ReportAttachment = mongoose.model(
  'ReportAttachment',
  reportAttachmentSchema
);
