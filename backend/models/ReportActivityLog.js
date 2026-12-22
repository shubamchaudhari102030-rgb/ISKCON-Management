import mongoose from 'mongoose';

const reportActivityLogSchema = new mongoose.Schema(
  {
    report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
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

reportActivityLogSchema.index({ report: 1, createdAt: 1 });
reportActivityLogSchema.index({ createdAt: -1 });

export const ReportActivityLog = mongoose.model(
  'ReportActivityLog',
  reportActivityLogSchema
);
