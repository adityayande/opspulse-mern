import { Incident, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { Runbook } from '../models/Runbook.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const [
    totalIncidents,
    activeIncidents,
    criticalActive,
    resolvedIncidents,
    statusCountsRaw,
    severityCountsRaw,
    services,
    runbookCount,
    recentIncidents,
  ] = await Promise.all([
    Incident.countDocuments(),
    Incident.countDocuments({ status: { $ne: 'resolved' } }),
    Incident.countDocuments({ status: { $ne: 'resolved' }, severity: 'SEV-1' }),
    Incident.find({ status: 'resolved', resolvedAt: { $ne: null } })
      .select('startedAt resolvedAt')
      .lean(),
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Service.find().sort({ status: 1, name: 1 }).lean(),
    Runbook.countDocuments(),
    Incident.find()
      .populate('service', 'name environment status')
      .sort({ updatedAt: -1 })
      .limit(6),
  ]);

  // Compute MTTR (Mean Time To Resolve) in minutes across resolved incidents
  let mttrMinutes = 0;
  if (resolvedIncidents.length > 0) {
    const totalMinutes = resolvedIncidents.reduce((sum, item) => {
      const diffMs = Math.max(0, new Date(item.resolvedAt) - new Date(item.startedAt));
      return sum + diffMs / 60000;
    }, 0);
    mttrMinutes = Math.round(totalMinutes / resolvedIncidents.length);
  }

  const statusMap = Object.fromEntries(statusCountsRaw.map((r) => [r._id, r.count]));
  const severityMap = Object.fromEntries(severityCountsRaw.map((r) => [r._id, r.count]));

  const incidentsByStatus = INCIDENT_STATUSES.map((status) => ({
    status,
    count: statusMap[status] || 0,
  }));

  const incidentsBySeverity = INCIDENT_SEVERITIES.map((severity) => ({
    severity,
    count: severityMap[severity] || 0,
  }));

  const totalServices = services.length;
  const operationalServices = services.filter((s) => s.status === 'operational').length;
  const uptimePercent =
    totalServices > 0 ? Math.round((operationalServices / totalServices) * 100) : 100;

  // Build recent activity feed from latest incident timeline entries
  const recentActivity = recentIncidents
    .flatMap((inc) =>
      (inc.timeline || []).map((entry) => ({
        id: String(entry._id),
        incidentId: inc.id,
        incidentKey: inc.key,
        incidentTitle: inc.title,
        type: entry.type,
        message: entry.message,
        authorName: entry.authorName,
        createdAt: entry.createdAt,
      }))
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  res.json({
    metrics: {
      totalIncidents,
      activeIncidents,
      criticalActive,
      resolvedCount: resolvedIncidents.length,
      mttrMinutes,
      totalServices,
      operationalServices,
      uptimePercent,
      runbookCount,
    },
    charts: {
      incidentsByStatus,
      incidentsBySeverity,
    },
    services: services.map((s) => ({
      id: String(s._id),
      name: s.name,
      environment: s.environment,
      status: s.status,
      owner: s.owner,
      version: s.version,
    })),
    recentIncidents: recentIncidents.map((inc) => inc.toJSON()),
    recentActivity,
  });
});
