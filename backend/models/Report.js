import mongoose from 'mongoose';
import {
  REPORT_MODERATION_FLAGS,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  REPORT_TYPES,
} from '../utils/constants.js';

const reportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true,
      match: /^IV-[0-9]{2}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    reportType: {
      type: String,
      enum: REPORT_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 150,
      default: 'Community Report',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 5000,
    },
    priority: {
      type: String,
      enum: REPORT_PRIORITIES,
      default: 'Medium',
      required: true,
      index: true,
    },
    anonymous: {
      type: Boolean,
      default: false,
      required: true,
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: 'Submitted',
      required: true,
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: null,
    },
    internalRemarks: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: null,
    },
    moderationFlag: {
      type: String,
      enum: REPORT_MODERATION_FLAGS,
      default: 'None',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      required: true,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

reportSchema.index({ user: 1, isArchived: 1, createdAt: -1 });
reportSchema.index({ isArchived: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
