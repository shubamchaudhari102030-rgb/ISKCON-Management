import mongoose from 'mongoose';
import { ALL_ADMIN_PERMISSIONS, USER_ROLES } from '../utils/constants.js';

const adminPermissionsSchema = new mongoose.Schema(
  {
    manageReports: { type: Boolean, default: true },
    manageSuggestions: { type: Boolean, default: true },
    manageDepartments: { type: Boolean, default: true },
    manageUsers: { type: Boolean, default: true },
    manageAnnouncements: { type: Boolean, default: true },
    viewAnalytics: { type: Boolean, default: true },
    viewActivityLogs: { type: Boolean, default: false },
    manageSettings: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
    },
    passwordHash: {
      type: String,
      select: false,
      default: null,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
      default: undefined,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'user',
      required: true,
    },
    permissions: {
      type: adminPermissionsSchema,
      default: () => ({}),
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = String(ret._id);
        if (ret.role === 'super_admin') {
          ret.permissions = { ...ALL_ADMIN_PERMISSIONS };
        } else if (ret.role !== 'admin') {
          delete ret.permissions;
        }
        delete ret.passwordHash;
        delete ret.resetPasswordTokenHash;
        delete ret.resetPasswordExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1 });

export const User = mongoose.model('User', userSchema);
