import { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { extractErrorMessage } from '../utils/format.js';

const INITIAL = {
  name: '',
  environment: 'production',
  status: 'operational',
  owner: '',
  version: 'v1.0.0',
  repoUrl: '',
  description: '',
};

export function ServiceModal({ open, onClose, onSave, service }) {
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (service) {
      setForm({
        name: service.name || '',
        environment: service.environment || 'production',
        status: service.status || 'operational',
        owner: service.owner || '',
        version: service.version || 'v1.0.0',
        repoUrl: service.repoUrl || '',
        description: service.description || '',
      });
    } else {
      setForm(INITIAL);
    }
  }, [open, service]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }
    if (form.owner.trim().length < 2) {
      setError('Owner team is required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        owner: form.owner.trim(),
        version: form.version.trim() || 'v1.0.0',
        repoUrl: form.repoUrl.trim(),
        description: form.description.trim(),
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
      title={service ? 'Edit Service' : 'Register Service'}
      subtitle="Track microservice health, ownership, and deployed version."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="svc-name">
              Service Name *
            </label>
            <input
              id="svc-name"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Payment Gateway"
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="svc-owner">
              Owner Team *
            </label>
            <input
              id="svc-owner"
              className="input-field"
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              placeholder="e.g. Core Platform"
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="svc-env">
              Environment
            </label>
            <select
              id="svc-env"
              className="input-field"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="svc-status">
              Health Status
            </label>
            <select
              id="svc-status"
              className="input-field"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="operational">Operational</option>
              <option value="degraded">Degraded</option>
              <option value="outage">Outage</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="svc-version">
              Version
            </label>
            <input
              id="svc-version"
              className="input-field font-mono"
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              placeholder="v1.0.0"
            />
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="svc-repo">
            Repository URL
          </label>
          <input
            id="svc-repo"
            type="url"
            className="input-field"
            value={form.repoUrl}
            onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
            placeholder="https://github.com/org/service"
          />
        </div>

        <div>
          <label className="label-text" htmlFor="svc-desc">
            Description
          </label>
          <textarea
            id="svc-desc"
            rows={3}
            className="input-field resize-none"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Key responsibilities, SLO targets, or dependencies..."
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : service ? 'Save changes' : 'Create service'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
