import mongoose from 'mongoose';
import { ACTIVITY_ENTITY_TYPES } from '../utils/constants.js';

const activityLogSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      enum: ACTIVITY_ENTITY_TYPES,
      required: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    entityLabel: {
      type: String,
      trim: true,
      maxlength: 180,
      default: null,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    oldValue: {
      type: String,
      default: null,
      maxlength: 3000,
    },
    newValue: {
      type: String,
      default: null,
      maxlength: 3000,
    },
    remarks: {
      type: String,
      default: null,
      maxlength: 1000,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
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

activityLogSchema.index({ entityType: 1, createdAt: -1 });
activityLogSchema.index({ entityId: 1, createdAt: 1 });
activityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
