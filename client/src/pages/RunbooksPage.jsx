import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  Pencil,
  Trash2,
  Copy,
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { RunbookModal } from '../components/RunbookModal.jsx';
import { extractErrorMessage } from '../utils/format.js';

export function RunbooksPage() {
  const toast = useToast();
  const [runbooks, setRunbooks] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);

      const [rbRes, svcRes] = await Promise.all([
        api.get(`/runbooks?${params.toString()}`),
        api.get('/services'),
      ]);
      setRunbooks(rbRes.items || []);
      setServices(svcRes.items || []);
      if (rbRes.items?.length && !expandedId) {
        setExpandedId(rbRes.items[0].id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category, toast, expandedId]);

  useEffect(() => {
    const timer = setTimeout(loadData, 180);
    return () => clearTimeout(timer);
  }, [search, category]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (payload) => {
    if (editing) {
      await api.patch(`/runbooks/${editing.id}`, payload);
      toast.success(`Updated "${payload.title}".`);
    } else {
      const res = await api.post('/runbooks', payload);
      setExpandedId(res.runbook.id);
      toast.success(`Created "${payload.title}".`);
    }
    await loadData();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/runbooks/${deleting.id}`);
      toast.success(`Deleted "${deleting.title}".`);
      setDeleting(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Runbook Library</h1>
          <p className="mt-1 text-sm text-slate-400">
            Actionable recovery playbooks linked directly to services and active incidents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          New Runbook
        </button>
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-3">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className="input-field pl-9"
            placeholder="Search runbooks by title, tag, summary, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          <option value="availability">Availability</option>
          <option value="latency">Latency</option>
          <option value="database">Database</option>
          <option value="deployment">Deployment</option>
          <option value="security">Security</option>
          <option value="networking">Networking</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading runbooks..." />
      ) : runbooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No runbooks found"
          description="Create a repeatable troubleshooting guide to accelerate incident response."
          action={
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              New Runbook
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {runbooks.map((rb) => {
            const expanded = expandedId === rb.id;
            return (
              <div key={rb.id} className="card overflow-hidden">
                <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : rb.id)}
                    className="flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium capitalize text-indigo-300">
                        {rb.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        {rb.estimatedMinutes} min
                      </span>
                      {rb.service && (
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                          {rb.service.name}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-slate-100">{rb.title}</h2>
                    <p className="mt-1 text-sm text-slate-400">{rb.summary}</p>
                    {rb.tags?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {rb.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-borderSubtle bg-slate-950/60 px-2 py-0.5 font-mono text-[10px] text-slate-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>

                  <div className="flex items-center gap-1 self-start">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(rb);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                      aria-label={`Edit ${rb.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(rb)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                      aria-label={`Delete ${rb.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : rb.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                      aria-label={expanded ? 'Collapse steps' : 'Expand steps'}
                    >
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-borderSubtle bg-slate-950/40 px-5 py-4">
                    <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                      <span className="font-medium uppercase tracking-wider">
                        Checklist ({rb.steps?.length || 0} steps)
                      </span>
                      <span>Owner: {rb.owner}</span>
                    </div>
                    {rb.steps?.length ? (
                      <ol className="space-y-2.5">
                        {rb.steps.map((step, idx) => {
                          const key = `${rb.id}-${idx}`;
                          return (
                            <li
                              key={step._id || key}
                              className="rounded-lg border border-borderSubtle bg-surface/70 p-3"
                            >
                              <p className="text-sm text-slate-200">
                                <span className="mr-2 font-mono text-xs text-indigo-400">
                                  {idx + 1}.
                                </span>
                                {step.label}
                              </p>
                              {step.command && (
                                <div className="mt-2 flex items-center justify-between gap-2 rounded bg-slate-950 px-3 py-2">
                                  <code className="overflow-x-auto font-mono text-xs text-emerald-300">
                                    {step.command}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => copyCommand(key, step.command)}
                                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                                    title="Copy command"
                                  >
                                    {copiedKey === key ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="text-xs text-slate-500">No steps documented yet.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <RunbookModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        runbook={editing}
        services={services}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete runbook?"
        message={`This removes "${deleting?.title || ''}" and unlinks it from any associated incidents.`}
      />
    </div>
  );
}
