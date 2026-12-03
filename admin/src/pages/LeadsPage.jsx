import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ClipboardList,
  Copy,
  Eye,
  FileSpreadsheet,
  Filter,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { exportToXlsx } from '@/lib/excel-export';
import { cn } from '@/lib/utils';
import { PageTitle } from '@/components/layout/PageTitle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import {
  TableBody,
  TableBulkBar,
  TableCell,
  TableCheckbox,
  TableEmpty,
  TableError,
  TableHead,
  TableHeader,
  TableRow,
  TableRowActions,
  TableV2,
  useTableSelection,
} from '@/components/ui/table-v2';
import LeadsDateRangePicker, { DATE_RANGE_PRESETS } from '@/components/leads/LeadsDateRangePicker';
import LeadsPagination from '@/components/leads/LeadsPagination';
import LeadQuickView from '@/components/leads/LeadQuickView';
import {
  FILTER_CONTROL_CLASS,
  LEAD_EXCEL_COLUMNS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  detectDatePreset,
  formatLeadTimestamp,
  getDatePresetRange,
  getLeadStatusMeta,
  mapLeadToExcelRow,
  parseLeadNotes,
  toWhatsAppNumber,
  toYmd,
} from '@/components/leads/leadUtils';

const CHEVRON_DEPTH = 14;

// Builds a CSS polygon clip-path for each segment in the status summary chevron bar
const chevronClipPath = (index, isLast) => {
  const right = isLast
    ? '100% 0, 100% 100%'
    : `calc(100% - ${CHEVRON_DEPTH}px) 0, 100% 50%, calc(100% - ${CHEVRON_DEPTH}px) 100%`;
  const notch = index === 0 ? '' : `, ${CHEVRON_DEPTH}px 50%`;
  return `polygon(0 0, ${right}, 0 100%${notch})`;
};

// Renders the horizontal chevron status bar matching Surokkha View2 aesthetics
const LeadsStatBar = ({ summary, loading, selectedStatuses, onToggleStatus }) => {
  const steps = [
    {
      key: 'all',
      label: 'Total Leads',
      value: summary.total,
      color: 'bg-slate-500/15 text-foreground',
      dot: 'bg-slate-500',
    },
    {
      key: 'pending',
      label: 'Pending',
      value: summary.pending,
      color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
      dot: 'bg-amber-500',
    },
    {
      key: 'contacted',
      label: 'Contacted',
      value: summary.contacted,
      color: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
      dot: 'bg-sky-500',
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      value: summary.scheduled,
      color: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400',
      dot: 'bg-indigo-500',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: summary.completed,
      color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
      dot: 'bg-emerald-500',
    },
    {
      key: 'paid',
      label: 'Paid',
      value: summary.paid,
      color: 'bg-teal-500/15 text-teal-700 dark:text-teal-400',
      dot: 'bg-teal-500',
    },
  ];

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[600px] items-stretch">
        {steps.map(({ key, label, value, color, dot }, index) => {
          const isActive = key === 'all' ? selectedStatuses.length === 0 : selectedStatuses.includes(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleStatus(key)}
              style={{
                clipPath: chevronClipPath(index, index === steps.length - 1),
                marginLeft: index === 0 ? 0 : -CHEVRON_DEPTH + 3,
              }}
              className={cn(
                'flex flex-1 cursor-pointer items-center justify-between gap-3 py-3 pr-6 text-left transition-opacity hover:opacity-90',
                index === 0 ? 'pl-5' : 'pl-8',
                color,
                isActive && 'ring-1 ring-inset ring-primary/40'
              )}
            >
              <span className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
                <span className={cn('size-2 rounded-full', dot)} />
                {label}
              </span>
              {loading ? (
                <Skeleton className="h-6 w-10" />
              ) : (
                <span className="text-lg font-bold tabular-nums sm:text-xl">
                  {Number(value || 0).toLocaleString()}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// Renders an inline status dropdown chip inside a TableV2 cell
const InlineStatusChip = ({ lead, onStatusChange, updating }) => {
  const meta = getLeadStatusMeta(lead.status);

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={updating}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-50',
            meta.tone
          )}
        >
          {updating ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <span className={cn('size-1.5 rounded-full', meta.dot)} />
          )}
          <span>{meta.label}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuLabel>Change Status</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {LEAD_STATUS_OPTIONS.map((opt) => (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => onStatusChange(lead, opt.value)}
              className="cursor-pointer gap-2 text-xs font-medium"
            >
              <span className={cn('size-2 rounded-full', opt.dot)} />
              <span>{opt.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

// Main admin Leads and Form Submissions page powered by TableV2, date range filtering, and Excel export
const LeadsPage = () => {
  const [leads, setLeads] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    contacted: 0,
    scheduled: 0,
    completed: 0,
    paid: 0,
    cancelled: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [exporting, setExporting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [activeLead, setActiveLead] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selection = useTableSelection(leads, (row) => row.id || row._id);
  const activePreset = detectDatePreset(dateFrom, dateTo);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryParams = useCallback(
    (overrides = {}) => {
      const params = {
        page: overrides.page ?? pagination.page,
        limit: overrides.limit ?? pagination.limit,
        sortBy: 'createdAt',
        sortOrder,
      };
      if (searchQuery) params.search = searchQuery;
      if (selectedStatuses.length > 0) params.status = selectedStatuses.join(',');
      if (sourceFilter && sourceFilter !== 'all') params.source = sourceFilter;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      return params;
    },
    [pagination.page, pagination.limit, sortOrder, searchQuery, selectedStatuses, sourceFilter, dateFrom, dateTo]
  );

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.get('/api/v1/inquiries', { params: buildQueryParams() });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      setLeads(rows);
      if (res.data?.summary) {
        setSummary(res.data.summary);
      }
      if (res.data?.pagination) {
        setPagination((prev) => ({
          ...prev,
          total: res.data.pagination.total ?? rows.length,
          totalPages: res.data.pagination.totalPages ?? 1,
        }));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleDateRangeChange = (from, to) => {
    setDateFrom(from);
    setDateTo(to);
    setPagination((prev) => ({ ...prev, page: 1 }));
    selection.clear();
  };

  const handlePresetBarClick = (presetKey) => {
    if (presetKey === 'custom') {
      setDatePickerOpen(true);
      return;
    }
    if (presetKey === 'all') {
      handleDateRangeChange('', '');
      return;
    }
    const [from, to] = getDatePresetRange(presetKey);
    handleDateRangeChange(from, to);
  };

  const toggleStatusFilter = (statusVal) => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    selection.clear();
    if (statusVal === 'all') {
      setSelectedStatuses([]);
      return;
    }
    setSelectedStatuses((prev) =>
      prev.includes(statusVal) ? prev.filter((item) => item !== statusVal) : [...prev, statusVal]
    );
  };

  const handleSourceChange = (nextSource) => {
    setSourceFilter(nextSource || 'all');
    setPagination((prev) => ({ ...prev, page: 1 }));
    selection.clear();
  };

  const hasActiveFilters = Boolean(
    searchQuery || selectedStatuses.length > 0 || sourceFilter !== 'all' || dateFrom || dateTo
  );

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setSelectedStatuses([]);
    setSourceFilter('all');
    setDateFrom('');
    setDateTo('');
    setPagination((prev) => ({ ...prev, page: 1 }));
    selection.clear();
  };

  const handleUpdateLead = async (id, payload) => {
    setUpdatingId(id);
    try {
      const res = await apiClient.put(`/api/v1/inquiries/${id}`, payload);
      const updated = res.data?.data;
      setLeads((prev) =>
        prev.map((row) => ((row.id || row._id) === id ? { ...row, ...payload, ...(updated || {}) } : row))
      );
      if (activeLead && (activeLead.id || activeLead._id) === id) {
        setActiveLead((prev) => (prev ? { ...prev, ...payload, ...(updated || {}) } : null));
      }
      toast.success('Lead updated successfully.');
      fetchLeads();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update lead.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleQuickStatus = (lead, nextStatus) => {
    const id = lead.id || lead._id;
    if (lead.status === nextStatus) return;
    handleUpdateLead(id, { status: nextStatus });
  };

  const handleBulkStatusUpdate = async (nextStatus) => {
    if (!selection.count || !nextStatus) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selection.selected.map((id) => apiClient.put(`/api/v1/inquiries/${id}`, { status: nextStatus }))
      );
      toast.success(`Updated ${selection.count} lead(s) to ${nextStatus}.`);
      selection.clear();
      fetchLeads();
    } catch (err) {
      toast.error('Some leads could not be updated.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConfirmDeleteSingle = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id || deleteTarget._id;
    setDeleting(true);
    try {
      await apiClient.delete(`/api/v1/inquiries/${id}`);
      toast.success('Lead deleted.');
      setDeleteTarget(null);
      if (activeLead && (activeLead.id || activeLead._id) === id) {
        setActiveLead(null);
      }
      selection.toggle(id, false);
      fetchLeads();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete lead.');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!selection.count) return;
    setDeleting(true);
    try {
      await Promise.all(selection.selected.map((id) => apiClient.delete(`/api/v1/inquiries/${id}`)));
      toast.success(`Deleted ${selection.count} lead(s).`);
      setBulkDeleteOpen(false);
      selection.clear();
      fetchLeads();
    } catch (err) {
      toast.error('Failed to delete selected leads.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = async (onlySelected = false) => {
    setExporting(true);
    try {
      let rowsToExport = [];
      if (onlySelected && selection.count > 0) {
        rowsToExport = leads.filter((row) => selection.isSelected(row.id || row._id));
      } else {
        const res = await apiClient.get('/api/v1/inquiries', {
          params: buildQueryParams({ page: 1, limit: 5000 }),
        });
        rowsToExport = Array.isArray(res.data?.data) ? res.data.data : [];
      }

      if (rowsToExport.length === 0) {
        toast.info('No leads found for the current filters.');
        return;
      }

      const excelRows = rowsToExport.map(mapLeadToExcelRow);
      const rangeSuffix = dateFrom && dateTo ? `${dateFrom}_to_${dateTo}` : toYmd(new Date());
      const filename = `cares_leads_${rangeSuffix}.xlsx`;

      await exportToXlsx(filename, 'Leads', LEAD_EXCEL_COLUMNS, excelRows);
      toast.success(`Exported ${excelRows.length} lead(s) to Excel.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export leads to Excel.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyPhone = (phone) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone);
    toast.success(`Copied ${phone}`);
  };

  const renderSortIcon = () => {
    if (sortOrder === 'asc') return <ArrowUp className="size-3.5" />;
    if (sortOrder === 'desc') return <ArrowDown className="size-3.5" />;
    return <ArrowUpDown className="size-3.5 opacity-60" />;
  };

  return (
    <div className="space-y-4 pb-10">
      <PageTitle
        title="Leads & Form Submissions"
        subtitle="Track free screening and assessment inquiries, filter by date range, and export leads to Excel."
        icon={ClipboardList}
        badge="LEADS"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchLeads}
              disabled={loading}
              icon={RefreshCw}
            >
              Refresh
            </Button>
            <Button
              type="button"
              variant="success"
              size="sm"
              onClick={() => handleExportExcel(false)}
              disabled={exporting}
            >
              {exporting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="size-4" />
              )}
              <span>{exporting ? 'Exporting...' : 'Export Excel'}</span>
            </Button>
          </div>
        }
      />

      <LeadsStatBar
        summary={summary}
        loading={loading}
        selectedStatuses={selectedStatuses}
        onToggleStatus={toggleStatusFilter}
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => handlePresetBarClick('all')}
          className={cn(
            'cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
            activePreset === 'all'
              ? 'border-primary bg-primary text-primary-foreground shadow-xs'
              : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          All Time
        </button>
        {DATE_RANGE_PRESETS.map((preset) => {
          const isActive = activePreset === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => handlePresetBarClick(preset.key)}
              className={cn(
                'cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
                isActive
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative xl:w-96">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 z-10 size-4 text-muted-foreground" />
          <Input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search parent, child, phone, area, notes..."
            className="h-9 pr-8 pl-8 text-sm"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute top-2.5 right-2.5 cursor-pointer text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetAllFilters}
              className="col-span-2 h-9 gap-1.5 text-muted-foreground hover:text-foreground sm:col-span-1"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </Button>
          )}

          <LeadsDateRangePicker
            from={dateFrom}
            to={dateTo}
            onChange={handleDateRangeChange}
            open={datePickerOpen}
            onOpenChange={setDatePickerOpen}
            className="col-span-2 sm:col-span-1"
          />

          <DropdownMenu>
            <DropdownMenuTrigger
              data-active={selectedStatuses.length > 0}
              className={FILTER_CONTROL_CLASS}
              aria-label="Filter by status"
            >
              <span className="truncate">
                <span className="text-muted-foreground">Status: </span>
                {selectedStatuses.length === 0 ? (
                  'All'
                ) : selectedStatuses.length === 1 ? (
                  <span className="font-semibold">
                    {getLeadStatusMeta(selectedStatuses[0]).label}
                  </span>
                ) : (
                  <span className="font-semibold">{selectedStatuses.length} selected</span>
                )}
              </span>
              <Filter className="size-4 shrink-0 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Lead Status</span>
                {selectedStatuses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleStatusFilter('all')}
                    className="cursor-pointer text-[11px] font-medium text-destructive underline"
                  >
                    Clear
                  </button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <DropdownMenuCheckboxItem
                  key={opt.value}
                  checked={selectedStatuses.includes(opt.value)}
                  onCheckedChange={() => toggleStatusFilter(opt.value)}
                  className="cursor-pointer gap-2 text-xs font-medium"
                >
                  <span className={cn('size-2 rounded-full', opt.dot)} />
                  {opt.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Select value={sourceFilter} onValueChange={handleSourceChange}>
            <SelectTrigger
              data-active={sourceFilter !== 'all'}
              aria-label="Filter by source"
              className={cn(FILTER_CONTROL_CLASS, 'w-auto data-[size=default]:h-9')}
            >
              <span className="truncate">
                <span className="text-muted-foreground">Source: </span>
                <span className={cn(sourceFilter !== 'all' && 'font-semibold')}>
                  {LEAD_SOURCE_OPTIONS.find((s) => s.value === sourceFilter)?.label || sourceFilter}
                </span>
              </span>
            </SelectTrigger>
            <SelectContent side="bottom" className="min-w-44">
              {LEAD_SOURCE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <TableBulkBar
        count={selection.count}
        onClear={selection.clear}
        onDelete={() => setBulkDeleteOpen(true)}
        deleting={deleting}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={exporting}
          onClick={() => handleExportExcel(true)}
          icon={FileSpreadsheet}
        >
          Export Selected
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={bulkBusy}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-primary/40 bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {bulkBusy ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5 text-primary" />}
            Set Status
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel>Update Selected</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LEAD_STATUS_OPTIONS.map((opt) => (
              <DropdownMenuItem
                key={opt.value}
                onClick={() => handleBulkStatusUpdate(opt.value)}
                className="cursor-pointer gap-2 text-xs font-medium"
              >
                <span className={cn('size-2 rounded-full', opt.dot)} />
                {opt.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableBulkBar>

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
        {errorMsg ? (
          <TableError title="Could not load leads">{errorMsg}</TableError>
        ) : (
          <TableV2>
            <TableHeader>
              <TableRow>
                <TableHead className="w-11">
                  <TableCheckbox
                    checked={selection.allOnPage}
                    indeterminate={selection.someOnPage && !selection.allOnPage}
                    onChange={selection.togglePage}
                    label="Select all leads on page"
                  />
                </TableHead>
                <TableHead className="min-w-[210px]">Parent & Phone</TableHead>
                <TableHead className="w-14 text-center">View</TableHead>
                <TableHead className="min-w-[160px]">Child Info</TableHead>
                <TableHead className="min-w-[170px]">Service & Source</TableHead>
                <TableHead className="min-w-[240px]">Area & Concerns</TableHead>
                <TableHead className="w-[140px]">
                  <button
                    type="button"
                    onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                    className="inline-flex cursor-pointer items-center gap-1 uppercase tracking-wider hover:opacity-80"
                  >
                    Submitted {renderSortIcon()}
                  </button>
                </TableHead>
                <TableHead className="w-[130px]">Status</TableHead>
                <TableHead className="w-16 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={`skeleton-${idx}`} className="hover:bg-transparent">
                    <TableCell>
                      <Skeleton className="size-4 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-1.5 h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mx-auto size-7 rounded-md" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-1.5 h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-1.5 h-4 w-28" />
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-48" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-1.5 h-4 w-20" />
                      <Skeleton className="h-3 w-14" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-20 rounded-md" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="ml-auto size-7 rounded-md" />
                    </TableCell>
                  </TableRow>
                ))
              ) : leads.length === 0 ? (
                <TableEmpty colSpan={9}>
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">No leads found</p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your date range or search filters.
                    </p>
                  </div>
                </TableEmpty>
              ) : (
                leads.map((lead) => {
                  const id = lead.id || lead._id;
                  const isSelected = selection.isSelected(id);
                  const ts = formatLeadTimestamp(lead.createdAt);
                  const parsed = parseLeadNotes(lead.notes);
                  const waNum = toWhatsAppNumber(lead.phone);
                  const previewLine = [parsed.area, parsed.concerns].filter(Boolean).join(' · ') || lead.notes;

                  return (
                    <TableRow
                      key={id}
                      data-state={isSelected ? 'selected' : undefined}
                      onClick={() => setActiveLead(lead)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <TableCheckbox
                          checked={isSelected}
                          onChange={(checked) => selection.toggle(id, checked)}
                          label={`Select ${lead.parentName}`}
                        />
                      </TableCell>

                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{lead.parentName || '—'}</p>
                          <div
                            className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={`tel:${lead.phone}`}
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              <Phone className="size-3" />
                              {lead.phone}
                            </a>
                            {waNum && (
                              <a
                                href={`https://wa.me/${waNum}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Message on WhatsApp"
                                className="inline-flex items-center text-emerald-600 hover:text-emerald-700"
                              >
                                <MessageCircle className="size-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setActiveLead(lead)}
                          title="Quick view"
                          aria-label="Quick view"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        >
                          <Eye className="size-4" />
                        </button>
                      </TableCell>

                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{lead.childName || '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {lead.childAge || parsed.ageGroup || '—'}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          <p className="max-w-[180px] truncate text-xs font-semibold text-foreground">
                            {lead.service || '—'}
                          </p>
                          <span className="inline-flex rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {lead.source || 'website'}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="whitespace-normal">
                        {previewLine ? (
                          <p
                            className="line-clamp-2 max-w-[280px] text-xs text-muted-foreground"
                            title={lead.notes}
                          >
                            {previewLine}
                          </p>
                        ) : (
                          <span className="text-xs text-muted-foreground/50">—</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <p className="text-xs font-medium text-foreground tabular-nums">{ts.date}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">{ts.time}</p>
                      </TableCell>

                      <TableCell>
                        <InlineStatusChip
                          lead={lead}
                          updating={updatingId === id}
                          onStatusChange={handleQuickStatus}
                        />
                      </TableCell>

                      <TableCell>
                        <TableRowActions label="Lead Actions">
                          <DropdownMenuItem
                            onClick={() => setActiveLead(lead)}
                            className="cursor-pointer gap-2"
                          >
                            <Eye className="text-muted-foreground" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleCopyPhone(lead.phone)}
                            className="cursor-pointer gap-2"
                          >
                            <Copy className="text-muted-foreground" />
                            Copy Phone
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleQuickStatus(lead, 'contacted')}
                            className="cursor-pointer gap-2"
                          >
                            <CheckCircle2 className="text-sky-600" />
                            Mark Contacted
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleQuickStatus(lead, 'scheduled')}
                            className="cursor-pointer gap-2"
                          >
                            <CheckCircle2 className="text-indigo-600" />
                            Mark Scheduled
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleQuickStatus(lead, 'completed')}
                            className="cursor-pointer gap-2"
                          >
                            <CheckCircle2 className="text-emerald-600" />
                            Mark Completed
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTarget(lead)}
                            className="cursor-pointer gap-2"
                          >
                            <Trash2 />
                            Delete Lead
                          </DropdownMenuItem>
                        </TableRowActions>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </TableV2>
        )}
      </div>

      <LeadsPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        pageSize={pagination.limit}
        shownCount={leads.length}
        onPageChange={(nextPage) => setPagination((prev) => ({ ...prev, page: nextPage }))}
        onPageSizeChange={(nextLimit) =>
          setPagination((prev) => ({ ...prev, limit: nextLimit, page: 1 }))
        }
      />

      <LeadQuickView
        lead={activeLead}
        open={Boolean(activeLead)}
        onOpenChange={(open) => {
          if (!open) setActiveLead(null);
        }}
        onUpdate={handleUpdateLead}
        onDelete={(target) => setDeleteTarget(target)}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Delete Lead?"
        description={`Are you sure you want to delete the lead from "${deleteTarget?.parentName || ''}"? This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        isDeleting={deleting}
        onConfirm={handleConfirmDeleteSingle}
      />

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={(open) => {
          if (!open && !deleting) setBulkDeleteOpen(false);
        }}
        title={`Delete ${selection.count} Selected Lead(s)?`}
        description="Are you sure you want to permanently delete all selected leads? This action cannot be undone."
        confirmText="Yes, Delete All"
        cancelText="Cancel"
        isDeleting={deleting}
        onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
};

export default LeadsPage;
