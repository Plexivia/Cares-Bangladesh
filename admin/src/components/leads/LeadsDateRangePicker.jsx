import React, { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useIsWide } from '@/hooks/useMediaQuery';
import {
  FILTER_CONTROL_CLASS,
  detectDatePreset,
  formatYmd,
  getDatePresetRange,
  parseYmd,
  toYmd,
} from './leadUtils';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const DATE_RANGE_PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'custom', label: 'Custom' },
];

// Resolves initial calendar month based on selected start date and viewport width
const initialMonth = (from, wide) => {
  const base = from ? parseYmd(from) : new Date();
  return new Date(base.getFullYear(), base.getMonth() - (wide && !from ? 1 : 0), 1);
};

// Renders a single interactive calendar month grid for range selection
const CalendarMonth = ({ year, month, draft, today, onPick, showPrev, showNext, onNav }) => {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const label = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const { from, to } = draft;

  return (
    <div className="w-[252px]">
      <div className="relative mb-2 flex h-8 items-center justify-center text-sm font-medium">
        {showPrev && (
          <button
            type="button"
            onClick={() => onNav(-1)}
            className="absolute left-0 inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}
        {label}
        {showNext && (
          <button
            type="button"
            onClick={() => onNav(1)}
            className="absolute right-0 inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 text-center text-[0.8rem] text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w} className="h-8 leading-8">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: first.getDay() }).map((_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: days }).map((_, i) => {
          const day = toYmd(new Date(year, month, i + 1));
          const isStart = day === from;
          const isEnd = day === to;
          const inRange = from && to && day > from && day < to;
          const isSpan = from && to && from !== to;

          return (
            <button
              key={day}
              type="button"
              onClick={() => onPick(day)}
              className={cn(
                'inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40',
                (isStart || isEnd) &&
                  'bg-primary font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                inRange && 'rounded-none bg-primary/15 hover:bg-primary/25',
                !isStart && !isEnd && !inRange && day === today && 'bg-accent font-semibold',
                isStart && isSpan && 'rounded-r-none',
                isEnd && isSpan && 'rounded-l-none'
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// Renders a calendar range picker with Today, Yesterday, Last 7 Days, This Month, and Custom presets
const LeadsDateRangePicker = ({
  from,
  to,
  onChange,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  className,
}) => {
  const isWide = useIsWide();
  const [internalOpen, setInternalOpen] = useState(false);
  const [draft, setDraft] = useState({ from, to });
  const [view, setView] = useState(() => initialMonth(from, isWide));
  const [customMode, setCustomMode] = useState(false);

  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpenState = (next) => {
    if (controlledOnOpenChange) controlledOnOpenChange(next);
    if (!isControlled) setInternalOpen(next);
  };

  const monthCount = isWide ? 2 : 1;
  const today = toYmd(new Date());
  const hasRange = Boolean(from);
  const activePreset = customMode ? 'custom' : detectDatePreset(from, to);

  const handleOpenChange = (nextOpen) => {
    if (nextOpen) {
      setDraft({ from, to });
      setView(initialMonth(from, isWide));
      setCustomMode(detectDatePreset(from, to) === 'custom');
    } else {
      setCustomMode(false);
    }
    setOpenState(nextOpen);
  };

  const pickDay = (day) => {
    setCustomMode(true);
    let next;
    if (!draft.from || draft.to) next = { from: day, to: '' };
    else if (day < draft.from) next = { from: day, to: draft.from };
    else next = { from: draft.from, to: day };
    setDraft(next);
    if (next.to) onChange(next.from, next.to);
  };

  const applyPreset = (presetKey) => {
    if (presetKey === 'custom') {
      setCustomMode(true);
      setDraft({ from: '', to: '' });
      return;
    }
    setCustomMode(false);
    const [a, b] = getDatePresetRange(presetKey);
    setDraft({ from: a, to: b });
    onChange(a, b);
    setOpenState(false);
  };

  const clearRange = () => {
    setCustomMode(false);
    setDraft({ from: '', to: '' });
    onChange('', '');
    setOpenState(false);
  };

  const finishPick = () => {
    if (draft.from && !draft.to) onChange(draft.from, draft.from);
    setCustomMode(false);
    setOpenState(false);
  };

  const triggerLabel = !from
    ? 'All Dates'
    : !to || from === to
      ? formatYmd(from)
      : `${formatYmd(from)} – ${formatYmd(to)}`;

  const hint = !draft.from
    ? 'Select a start date'
    : !draft.to
      ? 'Select an end date'
      : draft.from === draft.to
        ? formatYmd(draft.from)
        : `${formatYmd(draft.from)} – ${formatYmd(draft.to)}`;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger data-active={hasRange} className={cn(FILTER_CONTROL_CLASS, 'sm:min-w-56', className)}>
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays className="size-4 shrink-0 opacity-60" />
          <span className={cn('truncate', !hasRange && 'text-muted-foreground')}>{triggerLabel}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-60" />
      </PopoverTrigger>

      <PopoverContent align="end" className="w-auto max-w-[calc(100vw-1rem)] rounded-lg p-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-wrap gap-1 border-b pb-3 sm:w-36 sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0">
            {DATE_RANGE_PRESETS.map((preset) => {
              const isActive = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => applyPreset(preset.key)}
                  className={cn(
                    'cursor-pointer rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent',
                    isActive && 'bg-primary/10 font-semibold text-primary'
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={clearRange}
              className={cn(
                'cursor-pointer rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent',
                activePreset === 'all' && 'bg-primary/10 font-semibold text-primary'
              )}
            >
              All Time
            </button>
          </div>

          <div>
            <div className="flex gap-4">
              {Array.from({ length: monthCount }).map((_, i) => {
                const m = new Date(view.getFullYear(), view.getMonth() + i, 1);
                return (
                  <CalendarMonth
                    key={`${m.getFullYear()}-${m.getMonth()}`}
                    year={m.getFullYear()}
                    month={m.getMonth()}
                    draft={draft}
                    today={today}
                    onPick={pickDay}
                    showPrev={i === 0}
                    showNext={i === monthCount - 1}
                    onNav={(step) => setView((v) => new Date(v.getFullYear(), v.getMonth() + step, 1))}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
              <p className="truncate text-xs text-muted-foreground">{hint}</p>
              <div className="flex shrink-0 gap-2">
                <Button type="button" variant="outline" size="sm" onClick={clearRange}>
                  Clear
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={finishPick}>
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default LeadsDateRangePicker;
