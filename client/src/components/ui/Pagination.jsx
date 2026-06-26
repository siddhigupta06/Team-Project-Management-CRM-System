import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button.jsx';

export function Pagination({ meta, page, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-1 py-3 text-sm text-slate-500">
      <span>
        Page <span className="font-medium text-slate-700">{meta.page}</span> of {meta.totalPages}
        <span className="ml-2 text-slate-400">({meta.total} total)</span>
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={!meta.hasPrevPage} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft size={16} /> Prev
        </Button>
        <Button variant="secondary" disabled={!meta.hasNextPage} onClick={() => onPageChange(page + 1)}>
          Next <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
