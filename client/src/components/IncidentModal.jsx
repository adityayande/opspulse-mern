import { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { extractErrorMessage } from '../utils/format.js';

const INITIAL = {
  title: '',
  summary: '',
  severity: 'SEV-2',
  status: 'open',
  service: '',
  runbook: '',
  assignee: '',
  rootCause: '',
  resolutionNotes: '',
};

export function IncidentModal({
  open,
  onClose,
  onSave,
  incident,
  services = [],
  runbooks = [],
}) {
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (incident) {
      setForm({
        title: incident.title || '',
        summary: incident.summary || '',
        severity: incident.severity || 'SEV-2',
        status: incident.status || 'open',
        service: incident.service?.id || incident.service?._id || incident.service || '',
        runbook: incident.runbook?.id || incident.runbook?._id || incident.runbook || '',
        assignee: incident.assignee === 'Unassigned' ? '' : incident.assignee || '',
        rootCause: incident.rootCause || '',
        resolutionNotes: incident.resolutionNotes || '',
      });
    } else {
      setForm({
        ...INITIAL,
        service: services[0]?.id || '',
      });
    }
  }, [open, incident, services]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 4) {
      setError('Incident title must be at least 4 characters.');
      return;
    }
    if (form.summary.trim().length < 8) {
      setError('Summary must be at least 8 characters.');
      return;
    }
    if (!form.service) {
      setError('Please select an affected service.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        summary: form.summary.trim(),
        severity: form.severity,
        status: form.status,
        service: form.service,
        runbook: form.runbook || null,
        assignee: form.assignee.trim() || 'Unassigned',
        rootCause: form.rootCause.trim(),
        resolutionNotes: form.resolutionNotes.trim(),
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={incident ? `Edit ${incident.key}` : 'Report New Incident'}
      subtitle="Log impact, severity, owner, and optionally link a recovery runbook."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="label-text" htmlFor="inc-title">
            Incident Title *
          </label>
          <input
            id="inc-title"
            className="input-field"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Checkout API latency spike in ap-south-1"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="inc-sev">
              Severity
            </label>
            <select
              id="inc-sev"
              className="input-field"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              <option value="SEV-1">SEV-1 (Critical)</option>
              <option value="SEV-2">SEV-2 (High)</option>
              <option value="SEV-3">SEV-3 (Medium)</option>
              <option value="SEV-4">SEV-4 (Low)</option>
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="inc-status">
              Status
            </label>
            <select
              id="inc-status"
              className="input-field"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="inc-assignee">
              Assignee
            </label>
            <input
              id="inc-assignee"
              className="input-field"
              value={form.assignee}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
              placeholder="e.g. Aditya Yande"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="inc-service">
              Affected Service *
            </label>
            <select
              id="inc-service"
              className="input-field"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              required
            >
              <option value="">Select a service...</option>
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name} ({svc.environment})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="inc-runbook">
              Linked Runbook
            </label>
            <select
              id="inc-runbook"
              className="input-field"
              value={form.runbook}
              onChange={(e) => setForm({ ...form, runbook: e.target.value })}
            >
              <option value="">None linked</option>
              {runbooks.map((rb) => (
                <option key={rb.id} value={rb.id}>
                  {rb.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="inc-summary">
            Impact Summary *
          </label>
          <textarea
            id="inc-summary"
            rows={3}
            className="input-field resize-none"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="Describe customer impact, error symptoms, and detection source..."
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="inc-rca">
              Root Cause
            </label>
            <textarea
              id="inc-rca"
              rows={2}
              className="input-field resize-none"
              value={form.rootCause}
              onChange={(e) => setForm({ ...form, rootCause: e.target.value })}
              placeholder="Optional initial hypothesis or confirmed cause"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="inc-notes">
              Resolution Notes
            </label>
            <textarea
              id="inc-notes"
              rows={2}
              className="input-field resize-none"
              value={form.resolutionNotes}
              onChange={(e) => setForm({ ...form, resolutionNotes: e.target.value })}
              placeholder="Actions taken to mitigate or resolve"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : incident ? 'Save changes' : 'Create incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
