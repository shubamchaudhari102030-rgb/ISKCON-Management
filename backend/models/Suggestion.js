import mongoose from 'mongoose';
import { SUGGESTION_STATUSES } from '../utils/constants.js';

const suggestionSchema = new mongoose.Schema(
  {
    suggestionId: {
      type: String,
      required: true,
      unique: true,
      match: /^IV-SUG-[0-9]{2}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/,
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
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 5000,
    },
    anonymous: {
      type: Boolean,
      default: false,
      required: true,
    },
    status: {
      type: String,
      enum: SUGGESTION_STATUSES,
      default: 'Submitted',
      required: true,
      index: true,
    },
    adminResponse: {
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
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    implementedAt: {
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

suggestionSchema.index({ user: 1, createdAt: -1 });
suggestionSchema.index({ status: 1, createdAt: -1 });

export const Suggestion = mongoose.model('Suggestion', suggestionSchema);
