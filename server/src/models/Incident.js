import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'mitigated', 'resolved'];

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status_change', 'comment', 'update'],
      default: 'comment',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Timeline entry must be at most 1000 characters'],
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title must be at most 140 characters'],
    },
    summary: {
      type: String,
      required: [true, 'Incident summary is required'],
      trim: true,
      minlength: [8, 'Summary must be at least 8 characters'],
      maxlength: [2000, 'Summary must be at most 2000 characters'],
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'SEV-3',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required'],
    },
    runbook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [80, 'Assignee must be at most 80 characters'],
      default: 'Unassigned',
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rootCause: {
      type: String,
      trim: true,
      maxlength: [1000, 'Root cause must be at most 1000 characters'],
      default: '',
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Resolution notes must be at most 1000 characters'],
      default: '',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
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

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1, status: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
