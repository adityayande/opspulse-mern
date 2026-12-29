import { Modal } from './Modal.jsx';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm leading-relaxed text-slate-300">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button type="button" onClick={onClose} className="btn-secondary" disabled={busy}>
          Cancel
        </button>
        <button type="button" onClick={onConfirm} className="btn-danger" disabled={busy}>
          {busy ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
