import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { extractErrorMessage } from '../utils/format.js';

const INITIAL = {
  title: '',
  category: 'availability',
  service: '',
  summary: '',
  tagsText: '',
  estimatedMinutes: 15,
  owner: 'Platform SRE',
  steps: [{ label: '', command: '' }],
};

export function RunbookModal({ open, onClose, onSave, runbook, services = [] }) {
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (runbook) {
      setForm({
        title: runbook.title || '',
        category: runbook.category || 'availability',
        service: runbook.service?.id || runbook.service?._id || runbook.service || '',
        summary: runbook.summary || '',
        tagsText: (runbook.tags || []).join(', '),
        estimatedMinutes: runbook.estimatedMinutes || 15,
        owner: runbook.owner || 'Platform SRE',
        steps:
          runbook.steps && runbook.steps.length > 0
            ? runbook.steps.map((s) => ({ label: s.label || '', command: s.command || '' }))
            : [{ label: '', command: '' }],
      });
    } else {
      setForm(INITIAL);
    }
  }, [open, runbook]);

  const updateStep = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.steps];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, steps: next };
    });
  };

  const addStep = () => {
    setForm((prev) => ({
      ...prev,
      steps: [...prev.steps, { label: '', command: '' }],
    }));
  };

  const removeStep = (index) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.length > 1 ? prev.steps.filter((_, i) => i !== index) : prev.steps,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Runbook title must be at least 3 characters.');
      return;
    }
    if (form.summary.trim().length < 6) {
      setError('Summary must be at least 6 characters.');
      return;
    }

    const cleanedSteps = form.steps
      .map((s) => ({ label: s.label.trim(), command: s.command.trim() }))
      .filter((s) => s.label.length >= 2);

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        category: form.category,
        service: form.service || null,
        summary: form.summary.trim(),
        tags,
        estimatedMinutes: Number(form.estimatedMinutes) || 15,
        owner: form.owner.trim() || 'Platform SRE',
        steps: cleanedSteps,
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
      title={runbook ? 'Edit Runbook' : 'Create Runbook'}
      subtitle="Document repeatable recovery steps and diagnostic CLI commands."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="label-text" htmlFor="rb-title">
            Title *
          </label>
          <input
            id="rb-title"
            className="input-field"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Redis Eviction Spike Mitigation"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text" htmlFor="rb-cat">
              Category
            </label>
            <select
              id="rb-cat"
              className="input-field"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="availability">Availability</option>
              <option value="latency">Latency</option>
              <option value="database">Database</option>
              <option value="deployment">Deployment</option>
              <option value="security">Security</option>
              <option value="networking">Networking</option>
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="rb-service">
              Linked Service
            </label>
            <select
              id="rb-service"
              className="input-field"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
            >
              <option value="">General / All services</option>
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text" htmlFor="rb-mins">
              Est. Time (min)
            </label>
            <input
              id="rb-mins"
              type="number"
              min={1}
              max={480}
              className="input-field"
              value={form.estimatedMinutes}
              onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="rb-summary">
            Summary *
          </label>
          <textarea
            id="rb-summary"
            rows={2}
            className="input-field resize-none"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="When should responders use this runbook?"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="rb-tags">
              Tags (comma-separated)
            </label>
            <input
              id="rb-tags"
              className="input-field"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="k8s, rollback, latency"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="rb-owner">
              Owner Team
            </label>
            <input
              id="rb-owner"
              className="input-field"
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="label-text mb-0">Recovery Steps</span>
            <button
              type="button"
              onClick={addStep}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add step
            </button>
          </div>
          {form.steps.map((step, index) => (
            <div
              key={index}
              className="rounded-lg border border-borderSubtle bg-slate-950/50 p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs text-slate-300">
                  {index + 1}
                </span>
                <input
                  className="input-field py-1.5"
                  placeholder="Step description"
                  value={step.label}
                  onChange={(e) => updateStep(index, 'label', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeStep(index)}
                  className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  aria-label="Remove step"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                className="input-field py-1.5 font-mono text-xs"
                placeholder="Optional CLI command (e.g. kubectl rollout undo ...)"
                value={step.command}
                onChange={(e) => updateStep(index, 'command', e.target.value)}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : runbook ? 'Save changes' : 'Create runbook'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
