import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useIsWide } from '@/hooks/useMediaQuery';
import {
  FILTER_CONTROL_CLASS,
  PAGE_BUTTON_ACTIVE_CLASS,
  PAGE_BUTTON_CLASS,
  PAGE_SIZE_OPTIONS,
} from './leadUtils';

// Computes a centered sliding window of page numbers
const pageWindow = (current, total, size) => {
  const count = Math.min(total, size);
  const start = Math.max(1, Math.min(current - Math.floor(count / 2), total - count + 1));
  return Array.from({ length: count }, (_, i) => start + i);
};

// Renders TableV2 pagination bar with row range summary, page size selector, and page buttons
const LeadsPagination = ({ page, totalPages, total, pageSize, shownCount, onPageChange, onPageSizeChange }) => {
  const isWide = useIsWide();
  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end = total ? Math.min((page - 1) * pageSize + shownCount, total) : 0;
  const pages = pageWindow(page, totalPages, isWide ? 5 : 3);

  return (
    <div className="space-y-3 rounded-lg border bg-card px-3 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm whitespace-nowrap text-muted-foreground">
          {total ? (
            <>
              Showing <span className="font-semibold text-foreground">{start}–{end}</span> of{' '}
              <span className="font-semibold text-foreground">{total}</span>
            </>
          ) : (
            'No results'
          )}
        </p>

        <div className="flex items-center gap-2 text-sm">
          <span className="whitespace-nowrap text-muted-foreground">
            <span className="hidden sm:inline">Rows per page</span>
            <span className="sm:hidden">Per page</span>
          </span>
          <Select value={String(pageSize)} onValueChange={(v) => v && onPageSizeChange(Number(v))}>
            <SelectTrigger
              aria-label="Rows per page"
              className={cn(
                FILTER_CONTROL_CLASS,
                'h-8 w-20 data-[size=default]:h-8 sm:min-w-0 dark:bg-zinc-800 dark:hover:bg-zinc-700'
              )}
            >
              <span className="font-medium tabular-nums">{pageSize}</span>
            </SelectTrigger>
            <SelectContent side="top" className="min-w-24">
              {PAGE_SIZE_OPTIONS.map((size) => (
                <SelectItem key={size} value={String(size)} className="tabular-nums">
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
        <button
          type="button"
          className={cn(PAGE_BUTTON_CLASS, 'w-8 px-0')}
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(PAGE_BUTTON_CLASS, 'w-8', p === page && PAGE_BUTTON_ACTIVE_CLASS)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Page ${p}`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className={cn(PAGE_BUTTON_CLASS, 'w-8 px-0')}
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </button>
      </nav>
    </div>
  );
};

export default LeadsPagination;
