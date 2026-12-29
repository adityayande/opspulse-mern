import { Runbook, RUNBOOK_CATEGORIES } from '../models/Runbook.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/strings.js';

export const listRunbooks = asyncHandler(async (req, res) => {
  const { search, category, service } = req.query;
  const filter = {};

  if (category && RUNBOOK_CATEGORIES.includes(category)) {
    filter.category = category;
  }
  if (service && /^[a-fA-F0-9]{24}$/.test(String(service))) {
    filter.service = service;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { title: { $regex: safe, $options: 'i' } },
      { summary: { $regex: safe, $options: 'i' } },
      { tags: { $regex: safe, $options: 'i' } },
      { owner: { $regex: safe, $options: 'i' } },
    ];
  }

  const runbooks = await Runbook.find(filter)
    .populate('service', 'name environment status')
    .sort({ updatedAt: -1 });

  res.json({ items: runbooks.map((r) => r.toJSON()), total: runbooks.length });
});

export const getRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id).populate(
    'service',
    'name environment status'
  );
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }
  res.json({ runbook: runbook.toJSON() });
});

export const createRunbook = asyncHandler(async (req, res) => {
  if (req.body.service) {
    const serviceExists = await Service.exists({ _id: req.body.service });
    if (!serviceExists) {
      throw new AppError('Selected service does not exist.', 404);
    }
  }

  const normalizedTags = [...new Set((req.body.tags || []).map((t) => t.toLowerCase()))];

  const runbook = await Runbook.create({
    ...req.body,
    tags: normalizedTags,
    service: req.body.service || null,
    createdBy: req.user._id,
  });

  await runbook.populate('service', 'name environment status');
  res.status(201).json({ runbook: runbook.toJSON() });
});

export const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  if (req.body.service) {
    const serviceExists = await Service.exists({ _id: req.body.service });
    if (!serviceExists) {
      throw new AppError('Selected service does not exist.', 404);
    }
  }

  const updates = { ...req.body };
  if (updates.tags) {
    updates.tags = [...new Set(updates.tags.map((t) => t.toLowerCase()))];
  }

  Object.assign(runbook, updates);
  await runbook.save();
  await runbook.populate('service', 'name environment status');

  res.json({ runbook: runbook.toJSON() });
});

export const deleteRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  await Incident.updateMany({ runbook: runbook._id }, { $set: { runbook: null } });
  await runbook.deleteOne();

  res.json({ message: 'Runbook deleted successfully.', id: runbook.id });
});
