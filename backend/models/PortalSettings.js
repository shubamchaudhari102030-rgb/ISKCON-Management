import mongoose from 'mongoose';

const portalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'portal_settings',
    },
    portalName: {
      type: String,
      default: 'ISKCON VOICE',
      trim: true,
      maxlength: 80,
    },
    contactEmail: {
      type: String,
      default: 'voice-support@iskconcommunity.org',
      trim: true,
      maxlength: 255,
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true,
      maxlength: 40,
    },
    officeHours: {
      type: String,
      default: 'Daily, 9:00 AM – 6:00 PM',
      trim: true,
      maxlength: 120,
    },
    communityNotice: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    allowAnonymousReporting: {
      type: Boolean,
      default: true,
    },
    departmentsSeedVersion: {
      type: Number,
      default: 0,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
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

export const PortalSettings = mongoose.model('PortalSettings', portalSettingsSchema);
