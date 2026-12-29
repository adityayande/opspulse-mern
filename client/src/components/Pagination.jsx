import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, pages, total, limit, onPageChange }) {
  if (!total || pages <= 1) return null;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-borderSubtle px-5 py-3.5 text-xs text-slate-400 sm:flex-row">
      <span>
        Showing <strong className="text-slate-200">{start}</strong>–
        <strong className="text-slate-200">{end}</strong> of{' '}
        <strong className="text-slate-200">{total}</strong> results
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-secondary px-2.5 py-1.5 text-xs"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="px-2 font-mono text-slate-300">
          {page} / {pages}
        </span>
        <button
          type="button"
          className="btn-secondary px-2.5 py-1.5 text-xs"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
