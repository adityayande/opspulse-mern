import { Service, SERVICE_ENVIRONMENTS, SERVICE_STATUSES } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, slugify } from '../utils/strings.js';

export const listServices = asyncHandler(async (req, res) => {
  const { search, environment, status } = req.query;
  const filter = {};

  if (environment && SERVICE_ENVIRONMENTS.includes(environment)) {
    filter.environment = environment;
  }
  if (status && SERVICE_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { owner: { $regex: safe, $options: 'i' } },
      { description: { $regex: safe, $options: 'i' } },
    ];
  }

  const services = await Service.find(filter).sort({ status: 1, name: 1 });

  // Attach active incident counts per service in one aggregation query
  const activeCounts = await Incident.aggregate([
    { $match: { status: { $ne: 'resolved' } } },
    {
      $group: {
        _id: '$service',
        activeIncidents: { $sum: 1 },
        criticalIncidents: {
          $sum: { $cond: [{ $eq: ['$severity', 'SEV-1'] }, 1, 0] },
        },
      },
    },
  ]);

  const countsMap = new Map(
    activeCounts.map((row) => [
      String(row._id),
      { activeIncidents: row.activeIncidents, criticalIncidents: row.criticalIncidents },
    ])
  );

  const items = services.map((service) => {
    const json = service.toJSON();
    const stats = countsMap.get(json.id) || { activeIncidents: 0, criticalIncidents: 0 };
    return { ...json, ...stats };
  });

  res.json({ items, total: items.length });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  const [activeIncidents, runbooks] = await Promise.all([
    Incident.find({ service: service._id, status: { $ne: 'resolved' } })
      .sort({ createdAt: -1 })
      .limit(10),
    Runbook.find({ service: service._id }).sort({ title: 1 }),
  ]);

  res.json({
    service: service.toJSON(),
    activeIncidents: activeIncidents.map((i) => i.toJSON()),
    runbooks: runbooks.map((r) => r.toJSON()),
  });
});

export const createService = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.name);
  if (!slug) {
    throw new AppError('Service name must contain alphanumeric characters.', 400);
  }

  const existing = await Service.findOne({ slug });
  if (existing) {
    throw new AppError(`A service named "${req.body.name}" already exists.`, 409);
  }

  const service = await Service.create({
    ...req.body,
    slug,
    createdBy: req.user._id,
  });

  res.status(201).json({ service: service.toJSON() });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }

  if (req.body.name && req.body.name !== service.name) {
    const newSlug = slugify(req.body.name);
    if (!newSlug) {
      throw new AppError('Service name must contain alphanumeric characters.', 400);
    }
    const existing = await Service.findOne({ slug: newSlug, _id: { $ne: service._id } });
    if (existing) {
      throw new AppError(`A service named "${req.body.name}" already exists.`, 409);
    }
    service.slug = newSlug;
  }

  Object.assign(service, req.body);
  await service.save();

  res.json({ service: service.toJSON() });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }

  const linkedIncidents = await Incident.countDocuments({ service: service._id });
  if (linkedIncidents > 0) {
    throw new AppError(
      `Cannot delete "${service.name}" while ${linkedIncidents} incident(s) reference it. Resolve or remove those incidents first.`,
      409
    );
  }

  await Runbook.updateMany({ service: service._id }, { $set: { service: null } });
  await service.deleteOne();

  res.json({ message: 'Service deleted successfully.', id: service.id });
});
