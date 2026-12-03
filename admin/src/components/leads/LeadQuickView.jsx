import React, { useEffect, useState } from 'react';
import {
  Baby,
  Calendar,
  Check,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  LEAD_STATUS_OPTIONS,
  formatLeadTimestamp,
  getLeadStatusMeta,
  parseLeadNotes,
  toWhatsAppNumber,
} from './leadUtils';

// Renders a slide-over detail sheet for viewing and updating a lead submission
const LeadQuickView = ({ lead, open, onOpenChange, onUpdate, onDelete }) => {
  const [status, setStatus] = useState('pending');
  const [notes, setNotes] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (lead) {
      setStatus(lead.status || 'pending');
      setNotes(lead.notes || '');
      setPaidAmount(lead.paidAmount ? String(lead.paidAmount) : '');
    }
  }, [lead]);

  if (!lead) return null;

  const ts = formatLeadTimestamp(lead.createdAt);
  const parsed = parseLeadNotes(lead.notes);
  const statusMeta = getLeadStatusMeta(status);
  const waNum = toWhatsAppNumber(lead.phone);
  const initialPaidAmount = lead.paidAmount ? String(lead.paidAmount) : '';
  const isDirty =
    status !== (lead.status || 'pending') ||
    notes !== (lead.notes || '') ||
    paidAmount !== initialPaidAmount;

  const handleSave = async () => {
    setSaving(true);
    const payload = { status, notes };
    if (status === 'paid') {
      payload.isPaid = true;
      payload.paidAmount = Number(paidAmount) || 0;
    } else if (lead.isPaid) {
      payload.isPaid = false;
    }
    await onUpdate(lead.id || lead._id, payload);
    setSaving(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border bg-muted/30 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold', statusMeta.tone)}>
              <span className={cn('size-1.5 rounded-full', statusMeta.dot)} />
              {statusMeta.label}
            </span>
            {lead.source && (
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {lead.source}
              </span>
            )}
          </div>
          <SheetTitle className="mt-1 text-lg font-bold text-foreground">
            {lead.parentName || 'Unnamed Lead'}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            Submitted on {ts.full}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 p-5">
          <div className="flex flex-wrap gap-2">
            {lead.phone && (
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Phone className="size-3.5 text-primary" />
                {lead.phone}
              </a>
            )}
            {waNum && (
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="size-3.5" />
                WhatsApp
              </a>
            )}
            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <Mail className="size-3.5 text-primary" />
                {lead.email}
              </a>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5 text-xs">
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-muted-foreground">
                <User className="size-3.5" /> Parent Name
              </span>
              <p className="font-semibold text-foreground">{lead.parentName || '—'}</p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Baby className="size-3.5" /> Child Info
              </span>
              <p className="font-semibold text-foreground">
                {[lead.childName, lead.childAge].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Tag className="size-3.5" /> Service / Program
              </span>
              <p className="font-semibold text-foreground">{lead.service || '—'}</p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Calendar className="size-3.5" /> Preferred Date
              </span>
              <p className="font-semibold text-foreground">{lead.preferredDate || '—'}</p>
            </div>
          </div>

          {(parsed.city || parsed.area || parsed.ageGroup || parsed.concerns || parsed.otherConcern || parsed.tracking) && (
            <div className="space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-primary">
                <MapPin className="size-3.5" /> Screening Responses
              </p>
              {parsed.city && (
                <div>
                  <span className="text-muted-foreground">City: </span>
                  <span className="font-medium text-foreground">{parsed.city}</span>
                </div>
              )}
              {parsed.area && (
                <div>
                  <span className="text-muted-foreground">Area: </span>
                  <span className="font-medium text-foreground">{parsed.area}</span>
                </div>
              )}
              {parsed.ageGroup && (
                <div>
                  <span className="text-muted-foreground">Age Group: </span>
                  <span className="font-medium text-foreground">{parsed.ageGroup}</span>
                </div>
              )}
              {parsed.concerns && (
                <div>
                  <span className="text-muted-foreground">Concerns: </span>
                  <span className="font-medium text-foreground">{parsed.concerns}</span>
                </div>
              )}
              {parsed.otherConcern && (
                <div>
                  <span className="text-muted-foreground">Other Concern: </span>
                  <span className="font-medium text-foreground">{parsed.otherConcern}</span>
                </div>
              )}
              {parsed.tracking && (
                <div className="break-all pt-1 font-mono text-[11px] text-muted-foreground">
                  {parsed.tracking}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">Update Lead Status</label>
            <div className="flex flex-wrap gap-2">
              {LEAD_STATUS_OPTIONS.map((opt) => {
                const active = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all',
                      active
                        ? cn(opt.tone, 'ring-2 ring-primary/30 font-semibold')
                        : 'border-border bg-background text-muted-foreground hover:bg-muted'
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', opt.dot)} />
                    {opt.label}
                    {active && <Check className="size-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {status === 'paid' && (
            <div className="space-y-1.5 rounded-lg border border-teal-500/30 bg-teal-500/5 p-3">
              <label htmlFor="lead-paid-amount" className="text-xs font-semibold text-foreground">
                Paid Amount
              </label>
              <Input
                id="lead-paid-amount"
                type="number"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="e.g. 3000"
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Saving sends a one-time Meta Purchase event through the Conversions API. Leave blank to use
                the default purchase value from Meta Pixel settings.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="lead-notes" className="text-xs font-semibold text-foreground">
              Notes & Screening Details
            </label>
            <Textarea
              id="lead-notes"
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add follow-up remarks or call notes..."
              className="text-xs"
            />
          </div>
        </div>

        <SheetFooter className="flex-row items-center justify-between border-t border-border bg-muted/20 px-5 py-3">
          <Button
            type="button"
            variant="cancel"
            size="sm"
            onClick={() => onDelete(lead)}
            icon={Trash2}
          >
            Delete
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!isDirty || saving}
              onClick={handleSave}
            >
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              Save Changes
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default LeadQuickView;
