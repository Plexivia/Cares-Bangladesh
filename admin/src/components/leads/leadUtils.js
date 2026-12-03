export const LEAD_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', tone: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-400', dot: 'bg-amber-500' },
  { value: 'contacted', label: 'Contacted', tone: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-400', dot: 'bg-sky-500' },
  { value: 'scheduled', label: 'Scheduled', tone: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-400', dot: 'bg-indigo-500' },
  { value: 'completed', label: 'Completed', tone: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-400', dot: 'bg-emerald-500' },
  { value: 'paid', label: 'Paid', tone: 'bg-teal-500/15 text-teal-700 border-teal-500/30 dark:text-teal-400', dot: 'bg-teal-500' },
  { value: 'cancelled', label: 'Cancelled', tone: 'bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-400', dot: 'bg-rose-500' },
];

export const LEAD_SOURCE_OPTIONS = [
  { value: 'all', label: 'All Sources' },
  { value: 'free-screening', label: 'Free Screening' },
  { value: 'book-a-tour-page', label: 'Book a Tour' },
  { value: 'assessment-modal', label: 'Assessment Modal' },
  { value: 'location-contact-form', label: 'Contact Form' },
  { value: 'website', label: 'Website' },
];

export const PAGE_SIZE_OPTIONS = [10, 15, 20, 50];

export const FILTER_CONTROL_CLASS =
  'inline-flex h-9 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border border-primary/60 bg-zinc-100 px-2.5 text-sm whitespace-nowrap shadow-xs transition-colors outline-none hover:border-primary hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-ring/40 data-[active=true]:border-primary sm:min-w-40 sm:px-3 dark:bg-zinc-800 dark:hover:bg-zinc-700';

export const PAGE_BUTTON_CLASS =
  'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border border-primary/40 px-2 text-sm font-medium tabular-nums transition-colors outline-none hover:border-primary hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-35';

export const PAGE_BUTTON_ACTIVE_CLASS =
  'border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground';

// Pads a single-digit date number with a leading zero
const pad = (n) => String(n).padStart(2, '0');

// Converts a local Date instance into YYYY-MM-DD format
export const toYmd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Returns a new Date shifted by a number of calendar days
export const addDays = (d, n) => {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
};

// Parses a YYYY-MM-DD string into a local midnight Date
export const parseYmd = (s) => new Date(`${s}T00:00:00`);

// Formats a YYYY-MM-DD string into a readable day-month-year label
export const formatYmd = (s) => {
  if (!s) return '';
  const d = parseYmd(s);
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Formats an ISO timestamp into date and time display parts
export const formatLeadTimestamp = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '', full: '' };
  const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return { date, time, full: `${date}, ${time}` };
};

// Computes start and end YYYY-MM-DD bounds for a named date range preset
export const getDatePresetRange = (presetKey) => {
  const now = new Date();
  if (presetKey === 'today') {
    const t = toYmd(now);
    return [t, t];
  }
  if (presetKey === 'yesterday') {
    const y = toYmd(addDays(now, -1));
    return [y, y];
  }
  if (presetKey === '7d') {
    return [toYmd(addDays(now, -6)), toYmd(now)];
  }
  if (presetKey === 'month') {
    return [toYmd(new Date(now.getFullYear(), now.getMonth(), 1)), toYmd(now)];
  }
  return ['', ''];
};

// Detects which date preset matches the active dateFrom and dateTo range
export const detectDatePreset = (from, to) => {
  if (!from && !to) return 'all';
  const keys = ['today', 'yesterday', '7d', 'month'];
  for (const key of keys) {
    const [a, b] = getDatePresetRange(key);
    if (a === from && b === to) return key;
  }
  return 'custom';
};

// Returns badge styling metadata for a lead status value
export const getLeadStatusMeta = (status) => {
  const normalized = String(status || 'pending').toLowerCase();
  return LEAD_STATUS_OPTIONS.find((opt) => opt.value === normalized) || LEAD_STATUS_OPTIONS[0];
};

// Normalizes a Bangladeshi phone number into digits suitable for wa.me links
export const toWhatsAppNumber = (phone) => {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return digits;
};

// Extracts structured fields from Bangla free-screening notes text
export const parseLeadNotes = (notes) => {
  const lines = String(notes || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed = {
    city: '',
    area: '',
    ageGroup: '',
    concerns: '',
    otherConcern: '',
    tracking: '',
    extra: [],
  };

  lines.forEach((line) => {
    if (line.startsWith('শহর:')) parsed.city = line.replace('শহর:', '').trim();
    else if (line.startsWith('এলাকা:')) parsed.area = line.replace('এলাকা:', '').trim();
    else if (line.startsWith('বয়সের গ্রুপ:')) parsed.ageGroup = line.replace('বয়সের গ্রুপ:', '').trim();
    else if (line.startsWith('সমস্যা:')) parsed.concerns = line.replace('সমস্যা:', '').trim();
    else if (line.startsWith('অন্য সমস্যা:')) parsed.otherConcern = line.replace('অন্য সমস্যা:', '').trim();
    else if (line.startsWith('Tracking:')) parsed.tracking = line.replace('Tracking:', '').trim();
    else parsed.extra.push(line);
  });

  return parsed;
};

export const LEAD_EXCEL_COLUMNS = [
  'Submitted Date',
  'Parent Name',
  'Phone',
  'Child Name',
  'Child Age',
  'Service',
  'Source',
  'Status',
  'Paid Amount',
  'City',
  'Area',
  'Age Group',
  'Concerns',
  'Other Concern',
  'Preferred Date',
  'Email',
  'Tracking',
  'Notes',
];

// Maps an inquiry record into a flat row object ready for Excel export
export const mapLeadToExcelRow = (lead) => {
  const parsed = parseLeadNotes(lead.notes);
  const ts = formatLeadTimestamp(lead.createdAt);
  const statusMeta = getLeadStatusMeta(lead.status);

  return {
    'Submitted Date': ts.full,
    'Parent Name': lead.parentName || '',
    Phone: lead.phone || '',
    'Child Name': lead.childName || '',
    'Child Age': lead.childAge || '',
    Service: lead.service || '',
    Source: lead.source || '',
    Status: statusMeta.label,
    'Paid Amount': lead.isPaid ? Number(lead.paidAmount || 0) : '',
    City: parsed.city,
    Area: parsed.area,
    'Age Group': parsed.ageGroup,
    Concerns: parsed.concerns,
    'Other Concern': parsed.otherConcern,
    'Preferred Date': lead.preferredDate || '',
    Email: lead.email || '',
    Tracking: parsed.tracking,
    Notes: lead.notes || '',
  };
};
