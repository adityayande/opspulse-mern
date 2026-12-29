import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Server,
  Pencil,
  Trash2,
  ExternalLink,
  AlertOctagon,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ServiceModal } from '../components/ServiceModal.jsx';
import { EnvBadge, ServiceStatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, safeExternalUrl } from '../utils/format.js';

export function ServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [environment, setEnvironment] = useState('all');
  const [status, setStatus] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (environment !== 'all') params.set('environment', environment);
      if (status !== 'all') params.set('status', status);
      const res = await api.get(`/services?${params.toString()}`);
      setServices(res.items || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, environment, status, toast]);

  useEffect(() => {
    const timer = setTimeout(loadServices, 180);
    return () => clearTimeout(timer);
  }, [loadServices]);

  const handleSave = async (payload) => {
    if (editing) {
      await api.patch(`/services/${editing.id}`, payload);
      toast.success(`Updated ${payload.name}.`);
    } else {
      await api.post('/services', payload);
      toast.success(`Registered ${payload.name}.`);
    }
    await loadServices();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/services/${deleting.id}`);
      toast.success(`Deleted ${deleting.name}.`);
      setDeleting(null);
      await loadServices();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">Service Catalog</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track microservices, environments, release versions, and active incidents.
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
          Add Service
        </button>
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className="input-field pl-9"
            placeholder="Search by service name, team, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field"
          value={environment}
          onChange={(e) => setEnvironment(e.target.value)}
          aria-label="Filter by environment"
        >
          <option value="all">All environments</option>
          <option value="production">Production</option>
          <option value="staging">Staging</option>
          <option value="development">Development</option>
        </select>
        <select
          className="input-field"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by health status"
        >
          <option value="all">All statuses</option>
          <option value="operational">Operational</option>
          <option value="degraded">Degraded</option>
          <option value="outage">Outage</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading service catalog..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No services found"
          description="Register your first microservice or adjust your search filters."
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
              Add Service
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((svc) => {
            const safeRepo = safeExternalUrl(svc.repoUrl);
            return (
              <div
                key={svc.id}
                className="card flex flex-col justify-between p-5 transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-semibold leading-snug text-slate-100">{svc.name}</h2>
                      <p className="mt-0.5 text-xs text-slate-400">Owner: {svc.owner}</p>
                    </div>
                    <ServiceStatusBadge status={svc.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <EnvBadge environment={svc.environment} />
                    <span className="rounded-md border border-borderSubtle bg-slate-950/60 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {svc.version}
                    </span>
                    {svc.activeIncidents > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                        <AlertOctagon className="h-3 w-3" />
                        {svc.activeIncidents} active
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {svc.description || 'No description provided yet.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-borderSubtle pt-3.5">
                  {safeRepo ? (
                    <a
                      href={safeRepo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      Repository <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">No repo linked</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(svc);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                      aria-label={`Edit ${svc.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(svc)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                      aria-label={`Delete ${svc.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ServiceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        service={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete service?"
        message={`Remove "${deleting?.name || ''}" from the catalog. Note: deletion is blocked if incidents still reference this service.`}
      />
    </div>
  );
}
