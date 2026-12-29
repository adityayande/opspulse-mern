import {
  Incident,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { Runbook } from '../models/Runbook.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/strings.js';

const SORT_ALLOWLIST = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  updated: { updatedAt: -1 },
  severity: { severity: 1, createdAt: -1 },
};

async function generateIncidentKey() {
  const latest = await Incident.findOne().sort({ createdAt: -1 }).select('key').lean();
  let nextNum = 101;
  if (latest?.key) {
    const match = latest.key.match(/(\d+)$/);
    if (match) {
      nextNum = Math.max(nextNum, Number(match[1]) + 1);
    }
  }
  // Ensure uniqueness even under concurrent inserts
  let candidate = `INC-${nextNum}`;
  while (await Incident.exists({ key: candidate })) {
    nextNum += 1;
    candidate = `INC-${nextNum}`;
  }
  return candidate;
}

export const listIncidents = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    severity,
    service,
    sort = 'newest',
    page = '1',
    limit = '10',
  } = req.query;

  const filter = {};

  if (status === 'active') {
    filter.status = { $ne: 'resolved' };
  } else if (status && INCIDENT_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (severity && INCIDENT_SEVERITIES.includes(severity)) {
    filter.severity = severity;
  }

  if (service && /^[a-fA-F0-9]{24}$/.test(String(service))) {
    filter.service = service;
  }

  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { key: { $regex: safe, $options: 'i' } },
      { title: { $regex: safe, $options: 'i' } },
      { summary: { $regex: safe, $options: 'i' } },
      { assignee: { $regex: safe, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;
  const sortOrder = SORT_ALLOWLIST[sort] || SORT_ALLOWLIST.newest;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('service', 'name environment status')
      .populate('runbook', 'title category estimatedMinutes')
      .populate('reporter', 'name email title')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum),
    Incident.countDocuments(filter),
  ]);

  res.json({
    items: items.map((doc) => doc.toJSON()),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name environment status owner version repoUrl')
    .populate('runbook', 'title category summary estimatedMinutes steps tags owner')
    .populate('reporter', 'name email title');

  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  res.json({ incident: incident.toJSON() });
});

export const createIncident = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.body.service);
  if (!service) {
    throw new AppError('Selected service does not exist.', 404);
  }

  if (req.body.runbook) {
    const runbookExists = await Runbook.exists({ _id: req.body.runbook });
    if (!runbookExists) {
      throw new AppError('Selected runbook does not exist.', 404);
    }
  }

  const key = await generateIncidentKey();
  const startedAt = req.body.startedAt ? new Date(req.body.startedAt) : new Date();
  const status = req.body.status || 'open';
  const resolvedAt = status === 'resolved' ? new Date() : null;

  const incident = await Incident.create({
    ...req.body,
    key,
    runbook: req.body.runbook || null,
    reporter: req.user._id,
    startedAt,
    resolvedAt,
    timeline: [
      {
        type: 'created',
        message: `Incident ${key} opened (${req.body.severity}) affecting ${service.name}.`,
        authorName: req.user.name,
        author: req.user._id,
      },
    ],
  });

  await incident.populate([
    { path: 'service', select: 'name environment status' },
    { path: 'runbook', select: 'title category estimatedMinutes' },
    { path: 'reporter', select: 'name email title' },
  ]);

  res.status(201).json({ incident: incident.toJSON() });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  if (req.body.service) {
    const serviceExists = await Service.exists({ _id: req.body.service });
    if (!serviceExists) {
      throw new AppError('Selected service does not exist.', 404);
    }
  }

  if (req.body.runbook) {
    const runbookExists = await Runbook.exists({ _id: req.body.runbook });
    if (!runbookExists) {
      throw new AppError('Selected runbook does not exist.', 404);
    }
  }

  const prevStatus = incident.status;
  const prevSeverity = incident.severity;
  const prevAssignee = incident.assignee;

  Object.assign(incident, req.body);

  // Maintain resolvedAt and append automatic audit timeline entries
  if (req.body.status && req.body.status !== prevStatus) {
    if (req.body.status === 'resolved') {
      incident.resolvedAt = new Date();
    } else if (prevStatus === 'resolved') {
      incident.resolvedAt = null;
    }
    incident.timeline.push({
      type: 'status_change',
      message: `Status changed from "${prevStatus}" to "${req.body.status}".`,
      authorName: req.user.name,
      author: req.user._id,
    });
  }

  if (req.body.severity && req.body.severity !== prevSeverity) {
    incident.timeline.push({
      type: 'update',
      message: `Severity updated from ${prevSeverity} to ${req.body.severity}.`,
      authorName: req.user.name,
      author: req.user._id,
    });
  }

  if (req.body.assignee !== undefined && req.body.assignee !== prevAssignee) {
    incident.timeline.push({
      type: 'update',
      message: `Assignee updated to ${req.body.assignee || 'Unassigned'}.`,
      authorName: req.user.name,
      author: req.user._id,
    });
  }

  await incident.save();
  await incident.populate([
    { path: 'service', select: 'name environment status owner version repoUrl' },
    { path: 'runbook', select: 'title category summary estimatedMinutes steps tags owner' },
    { path: 'reporter', select: 'name email title' },
  ]);

  res.json({ incident: incident.toJSON() });
});

export const addTimelineComment = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  incident.timeline.push({
    type: 'comment',
    message: req.body.message,
    authorName: req.user.name,
    author: req.user._id,
  });

  await incident.save();
  await incident.populate([
    { path: 'service', select: 'name environment status owner version repoUrl' },
    { path: 'runbook', select: 'title category summary estimatedMinutes steps tags owner' },
    { path: 'reporter', select: 'name email title' },
  ]);

  res.status(201).json({ incident: incident.toJSON() });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  await incident.deleteOne();
  res.json({ message: 'Incident deleted successfully.', id: incident.id });
});
