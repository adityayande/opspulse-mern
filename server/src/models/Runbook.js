import mongoose from 'mongoose';

export const RUNBOOK_CATEGORIES = [
  'availability',
  'latency',
  'database',
  'deployment',
  'security',
  'networking',
];

const runbookStepSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: [240, 'Step label must be at most 240 characters'],
    },
    command: {
      type: String,
      trim: true,
      maxlength: [400, 'Command must be at most 400 characters'],
      default: '',
    },
  },
  { _id: true }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    category: {
      type: String,
      enum: RUNBOOK_CATEGORIES,
      default: 'availability',
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    summary: {
      type: String,
      required: [true, 'Summary is required'],
      trim: true,
      maxlength: [400, 'Summary must be at most 400 characters'],
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'A runbook can have at most 10 tags',
      },
    },
    steps: {
      type: [runbookStepSchema],
      default: [],
    },
    estimatedMinutes: {
      type: Number,
      min: [1, 'Estimated time must be at least 1 minute'],
      max: [480, 'Estimated time must be at most 480 minutes'],
      default: 15,
    },
    owner: {
      type: String,
      trim: true,
      maxlength: [60, 'Owner must be at most 60 characters'],
      default: 'Platform SRE',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

runbookSchema.index({ category: 1, createdAt: -1 });
runbookSchema.index({ tags: 1 });

export const Runbook = mongoose.model('Runbook', runbookSchema);
