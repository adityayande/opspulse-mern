import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Server,
  Plus,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '../api/client.js';
import { StatCard } from '../components/StatCard.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import {
  IncidentStatusBadge,
  ServiceStatusBadge,
  SeverityBadge,
} from '../components/StatusBadge.jsx';
import { formatDurationMinutes, formatRelativeTime, extractErrorMessage } from '../utils/format.js';

const SEVERITY_COLORS = {
  'SEV-1': '#fb7185',
  'SEV-2': '#fbbf24',
  'SEV-3': '#38bdf8',
  'SEV-4': '#94a3b8',
};

const STATUS_COLORS = {
  open: '#fb7185',
  investigating: '#38bdf8',
  mitigated: '#fbbf24',
  resolved: '#34d399',
};

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (loading) return <LoadingSpinner label="Loading operations overview..." />;

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-rose-300">{error}</p>
        <button type="button" onClick={fetchSummary} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const { metrics, charts, services, recentIncidents, recentActivity } = data;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live incident posture, service health, and mean time to resolution.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={fetchSummary} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link to="/incidents?new=1" className="btn-primary">
            <Plus className="h-4 w-4" />
            Report Incident
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Incidents"
          value={metrics.activeIncidents}
          hint={`${metrics.criticalActive} SEV-1 critical active`}
          icon={AlertOctagon}
          accent={metrics.criticalActive > 0 ? 'rose' : 'amber'}
        />
        <StatCard
          label="Services Healthy"
          value={`${metrics.operationalServices}/${metrics.totalServices}`}
          hint={`${metrics.uptimePercent}% operational right now`}
          icon={Server}
          accent={metrics.uptimePercent === 100 ? 'emerald' : 'indigo'}
        />
        <StatCard
          label="Mean Time To Resolve"
          value={formatDurationMinutes(metrics.mttrMinutes)}
          hint={`Based on ${metrics.resolvedCount} resolved incident(s)`}
          icon={Clock}
          accent="sky"
        />
        <StatCard
          label="Runbooks Available"
          value={metrics.runbookCount}
          hint={`${metrics.totalIncidents} total incidents tracked`}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-100">Incidents by Severity</h2>
          <p className="mt-0.5 text-xs text-slate-400">Distribution across all recorded incidents</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.incidentsBySeverity} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <XAxis dataKey="severity" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {charts.incidentsBySeverity.map((entry) => (
                    <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] || '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-100">Incidents by Lifecycle Stage</h2>
          <p className="mt-0.5 text-xs text-slate-400">Current workflow breakdown</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.incidentsByStatus} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="status"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)}
                />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {charts.incidentsByStatus.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom split: Recent Incidents + Service Health / Activity */}
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-borderSubtle px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-100">Recent Incidents</h2>
            <Link
              to="/incidents"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-borderSubtle">
            {recentIncidents.map((inc) => (
              <Link
                key={inc.id}
                to={`/incidents/${inc.id}`}
                className="flex flex-col gap-2 px-5 py-3.5 transition hover:bg-surfaceHover/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-indigo-300">{inc.key}</span>
                    <SeverityBadge severity={inc.severity} />
                    <span className="truncate text-sm font-medium text-slate-100">{inc.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {inc.service?.name || 'Unknown service'} • Assignee: {inc.assignee} • Updated{' '}
                    {formatRelativeTime(inc.updatedAt)}
                  </p>
                </div>
                <div className="shrink-0">
                  <IncidentStatusBadge status={inc.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-borderSubtle px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-100">Service Health</h2>
              <Link to="/services" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
                Manage
              </Link>
            </div>
            <div className="divide-y divide-borderSubtle">
              {services.slice(0, 6).map((svc) => (
                <div key={svc.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">{svc.name}</p>
                    <p className="text-xs text-slate-400">
                      <span className="capitalize">{svc.environment}</span> •{' '}
                      <span className="font-mono">{svc.version}</span>
                    </p>
                  </div>
                  <ServiceStatusBadge status={svc.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-borderSubtle px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-100">Recent Activity</h2>
            </div>
            <div className="divide-y divide-borderSubtle">
              {recentActivity.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={`/incidents/${item.incidentId}`}
                  className="block px-5 py-3 transition hover:bg-surfaceHover/50"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-indigo-300">{item.incidentKey}</span>
                    <span className="text-slate-500">{formatRelativeTime(item.createdAt)}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-300">{item.message}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.authorName}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
