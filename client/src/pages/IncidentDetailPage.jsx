import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Send,
  BookOpen,
  Copy,
  Check,
  Clock,
  Server,
  User,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { IncidentModal } from '../components/IncidentModal.jsx';
import {
  EnvBadge,
  IncidentStatusBadge,
  ServiceStatusBadge,
  SeverityBadge,
} from '../components/StatusBadge.jsx';
import {
  extractErrorMessage,
  formatDateTime,
  formatDurationMinutes,
  formatRelativeTime,
} from '../utils/format.js';

const STATUS_FLOW = ['open', 'investigating', 'mitigated', 'resolved'];

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [incident, setIncident] = useState(null);
  const [services, setServices] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [incRes, svcRes, rbRes] = await Promise.all([
        api.get(`/incidents/${id}`),
        api.get('/services'),
        api.get('/runbooks'),
      ]);
      setIncident(incRes.incident);
      setServices(svcRes.items || []);
      setRunbooks(rbRes.items || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
      navigate('/incidents', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (nextStatus) => {
    if (!incident || incident.status === nextStatus) return;
    setStatusBusy(true);
    try {
      const res = await api.patch(`/incidents/${incident.id}`, { status: nextStatus });
      setIncident(res.incident);
      toast.success(`Status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setStatusBusy(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 2) return;
    setCommentBusy(true);
    try {
      const res = await api.post(`/incidents/${incident.id}/timeline`, {
        message: comment.trim(),
      });
      setIncident(res.incident);
      setComment('');
      toast.success('Timeline update posted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCommentBusy(false);
    }
  };

  const handleEdit = async (payload) => {
    const res = await api.patch(`/incidents/${incident.id}`, payload);
    setIncident(res.incident);
    toast.success(`Updated ${incident.key}.`);
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/incidents/${incident.id}`);
      toast.success(`Deleted ${incident.key}.`);
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
      setDeleteBusy(false);
    }
  };

  const copyCommand = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading incident details..." />;
  if (!incident) return null;

  const durationMin = incident.resolvedAt
    ? Math.max(
        1,
        Math.round((new Date(incident.resolvedAt) - new Date(incident.startedAt)) / 60000)
      )
    : Math.max(1, Math.round((Date.now() - new Date(incident.startedAt)) / 60000));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-2">
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to incidents
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-indigo-300">{incident.key}</span>
            <SeverityBadge severity={incident.severity} />
            <IncidentStatusBadge status={incident.status} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">{incident.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Lifecycle switcher */}
      <div className="card p-4">
        <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-slate-400">
          Transition Incident Status
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STATUS_FLOW.map((stage) => {
            const active = incident.status === stage;
            return (
              <button
                key={stage}
                type="button"
                disabled={statusBusy}
                onClick={() => handleStatusChange(stage)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                    : 'border-borderSubtle bg-slate-950/50 text-slate-400 hover:border-slate-600 hover:text-slate-100'
                }`}
              >
                {stage}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left main column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-4 p-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Impact Summary</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                {incident.summary}
              </p>
            </div>
            {(incident.rootCause || incident.resolutionNotes) && (
              <div className="grid gap-4 border-t border-borderSubtle pt-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Root Cause
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {incident.rootCause || 'Not yet identified.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Resolution Notes
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {incident.resolutionNotes || 'Pending resolution.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Linked Runbook */}
          {incident.runbook && (
            <div className="card p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      {incident.runbook.title}
                    </h2>
                    <p className="text-xs text-slate-400 capitalize">
                      {incident.runbook.category} • Est. {incident.runbook.estimatedMinutes} min
                    </p>
                  </div>
                </div>
                <Link to="/runbooks" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
                  Open library
                </Link>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {incident.runbook.summary}
              </p>

              {incident.runbook.steps?.length > 0 && (
                <ol className="mt-4 space-y-2.5">
                  {incident.runbook.steps.map((step, idx) => (
                    <li
                      key={step._id || idx}
                      className="rounded-lg border border-borderSubtle bg-slate-950/60 p-3"
                    >
                      <p className="text-xs font-medium text-slate-200">
                        <span className="mr-2 font-mono text-indigo-400">{idx + 1}.</span>
                        {step.label}
                      </p>
                      {step.command && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded bg-slate-900 px-2.5 py-1.5">
                          <code className="overflow-x-auto font-mono text-[11px] text-emerald-300">
                            {step.command}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyCommand(`${idx}`, step.command)}
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                            title="Copy command"
                          >
                            {copiedKey === `${idx}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="card p-6">
            <h2 className="text-sm font-semibold text-slate-100">Audit Timeline</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Chronological updates, status transitions, and responder notes.
            </p>

            <form onSubmit={handleComment} className="mt-4 flex gap-2">
              <input
                className="input-field"
                placeholder="Post an investigation update or mitigation note..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button
                type="submit"
                className="btn-primary shrink-0"
                disabled={commentBusy || comment.trim().length < 2}
              >
                <Send className="h-4 w-4" />
                Post
              </button>
            </form>

            <div className="mt-6 space-y-4 border-l border-borderSubtle pl-4">
              {[...(incident.timeline || [])].reverse().map((entry) => (
                <div key={entry._id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface ${
                      entry.type === 'status_change'
                        ? 'bg-indigo-400'
                        : entry.type === 'created'
                          ? 'bg-emerald-400'
                          : 'bg-slate-400'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-slate-200">{entry.authorName}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                      {entry.type.replace('_', ' ')}
                    </span>
                    <span className="text-slate-500">{formatRelativeTime(entry.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-300">{entry.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right metadata column */}
        <div className="space-y-4">
          <div className="card space-y-4 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Incident Details
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Server className="mt-0.5 h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-xs text-slate-400">Affected Service</p>
                  <p className="font-medium text-slate-100">{incident.service?.name || '—'}</p>
                  {incident.service && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <EnvBadge environment={incident.service.environment} />
                      <ServiceStatusBadge status={incident.service.status} />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-xs text-slate-400">Assignee</p>
                  <p className="font-medium text-slate-100">{incident.assignee}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Reported by {incident.reporter?.name || 'Unknown'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-xs text-slate-400">
                    {incident.resolvedAt ? 'Total Time to Resolve' : 'Elapsed Duration'}
                  </p>
                  <p className="font-mono font-medium text-slate-100">
                    {formatDurationMinutes(durationMin)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Started {formatDateTime(incident.startedAt)}
                  </p>
                  {incident.resolvedAt && (
                    <p className="text-xs text-emerald-400">
                      Resolved {formatDateTime(incident.resolvedAt)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <IncidentModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={handleEdit}
        incident={incident}
        services={services}
        runbooks={runbooks}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete incident?"
        message={`This permanently removes ${incident.key} and its audit timeline.`}
      />
    </div>
  );
}
