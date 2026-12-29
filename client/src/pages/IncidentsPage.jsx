import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  AlertOctagon,
  Pencil,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { IncidentModal } from '../components/IncidentModal.jsx';
import { IncidentStatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatRelativeTime } from '../utils/format.js';

export function IncidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, pages: 1 });
  const [services, setServices] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadMetadata = useCallback(async () => {
    try {
      const [svcRes, rbRes] = await Promise.all([api.get('/services'), api.get('/runbooks')]);
      setServices(svcRes.items || []);
      setRunbooks(rbRes.items || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [toast]);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '8',
        sort,
      });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'all') params.set('status', status);
      if (severity !== 'all') params.set('severity', severity);
      if (serviceFilter !== 'all') params.set('service', serviceFilter);

      const res = await api.get(`/incidents?${params.toString()}`);
      setIncidents(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, severity, serviceFilter, sort, toast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    const timer = setTimeout(loadIncidents, 180);
    return () => clearTimeout(timer);
  }, [loadIncidents]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleSave = async (payload) => {
    if (editing) {
      await api.patch(`/incidents/${editing.id}`, payload);
      toast.success(`Updated ${editing.key}.`);
    } else {
      const res = await api.post('/incidents', payload);
      toast.success(`Created ${res.incident.key}.`);
    }
    await loadIncidents();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/incidents/${deleting.id}`);
      toast.success(`Deleted ${deleting.key}.`);
      setDeleting(null);
      await loadIncidents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setSeverity('all');
    setServiceFilter('all');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Incidents</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track active outages, assign responders, and audit resolution timelines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary"
          disabled={services.length === 0}
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </button>
      </div>

      {/* Filters bar */}
      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className="input-field pl-9"
              placeholder="Search by key (INC-101), title, or assignee..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="input-field"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active (unresolved)</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="mitigated">Mitigated</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            className="input-field"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by severity"
          >
            <option value="all">All severities</option>
            <option value="SEV-1">SEV-1</option>
            <option value="SEV-2">SEV-2</option>
            <option value="SEV-3">SEV-3</option>
            <option value="SEV-4">SEV-4</option>
          </select>

          <select
            className="input-field"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort incidents"
          >
            <option value="newest">Sort: Newest</option>
            <option value="updated">Sort: Recently updated</option>
            <option value="severity">Sort: Highest severity</option>
            <option value="oldest">Sort: Oldest</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="inc-service-filter">Service:</label>
            <select
              id="inc-service-filter"
              className="rounded-md border border-borderSubtle bg-slate-950/70 px-2.5 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          {(search || status !== 'all' || severity !== 'all' || serviceFilter !== 'all') && (
            <button type="button" onClick={resetFilters} className="text-indigo-400 hover:text-indigo-300">
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Incidents list */}
      {loading ? (
        <LoadingSpinner label="Fetching incidents..." />
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title="No matching incidents"
          description="Try widening your filters or report a new incident to start tracking."
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-borderSubtle bg-slate-950/50 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Incident</th>
                  <th className="px-4 py-3.5 font-medium">Severity</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium">Service</th>
                  <th className="px-4 py-3.5 font-medium">Assignee</th>
                  <th className="px-4 py-3.5 font-medium">Updated</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="transition hover:bg-surfaceHover/50">
                    <td className="px-5 py-4">
                      <Link
                        to={`/incidents/${inc.id}`}
                        className="group block max-w-md"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-indigo-300">{inc.key}</span>
                          {inc.runbook && (
                            <span
                              title={`Linked runbook: ${inc.runbook.title}`}
                              className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                            >
                              <BookOpen className="h-3 w-3 text-indigo-400" />
                              Runbook
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-medium text-slate-100 group-hover:text-indigo-300">
                          {inc.title}
                        </p>
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="px-4 py-4">
                      <IncidentStatusBadge status={inc.status} />
                    </td>
                    <td className="px-4 py-4 text-slate-300">
                      {inc.service?.name || '—'}
                    </td>
                    <td className="px-4 py-4 text-slate-300">{inc.assignee}</td>
                    <td className="px-4 py-4 text-xs text-slate-400">
                      {formatRelativeTime(inc.updatedAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(inc);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                          title="Edit incident"
                          aria-label={`Edit ${inc.key}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(inc)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                          title="Delete incident"
                          aria-label={`Delete ${inc.key}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      <IncidentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        incident={editing}
        services={services}
        runbooks={runbooks}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete incident?"
        message={`This will permanently remove ${deleting?.key || ''} ("${deleting?.title || ''}") and its audit timeline from MongoDB.`}
      />
    </div>
  );
}
