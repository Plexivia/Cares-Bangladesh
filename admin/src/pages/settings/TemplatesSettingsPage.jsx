import React, { useEffect, useState } from 'react';
import {
  FileText,
  LayoutTemplate,
  Loader2,
  Mail,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import logoImg from '@/assets/logo.png';

const TEMPLATE_PRESETS = {
  modern: {
    id: 'modern',
    name: 'Modern Clean',
    description: 'Contemporary teal & coral palette with clean layout',
    branding: {
      primaryColor: '#0E6E6A',
      secondaryColor: '#F2704E',
      darkColor: '#0f172a',
      lightBgColor: '#f8fafc',
      fontFamily: 'Inter, sans-serif',
      borderRadius: '8px',
    },
    header: {
      logoHeight: 64,
      logoPlacement: 'left',
      showHeaderAccent: true,
      documentTitle: 'INVOICE & RECEIPT',
      documentSubtitle: 'Therapy & Assessment Services',
      showWatermark: false,
      watermarkText: 'PAID',
    },
    table: {
      showCode: true,
      showUnitPrice: true,
      zebraStripes: true,
      currencySymbol: '৳',
    },
    footer: {
      showNotes: true,
      showTerms: true,
      showSignatures: true,
      showQrCode: true,
      notesText: "Thank you for trusting Cares Bangladesh with your child's development.",
      termsText: 'Please bring this receipt during your scheduled therapy or assessment session.',
    },
    email: {
      bannerBg: '#0E6E6A',
      buttonColor: '#F2704E',
      buttonText: 'Visit Cares Bangladesh',
      footerText: 'Cares Bangladesh · Child Therapy & Development Center, Basabo, Dhaka',
    },
  },
  minimalist: {
    id: 'minimalist',
    name: 'Minimalist Mono',
    description: 'Clean monochrome typography and sharp corners',
    branding: {
      primaryColor: '#18181b',
      secondaryColor: '#52525b',
      darkColor: '#18181b',
      lightBgColor: '#fafafa',
      fontFamily: 'Inter, sans-serif',
      borderRadius: '0px',
    },
    header: {
      logoHeight: 56,
      logoPlacement: 'center',
      showHeaderAccent: false,
      documentTitle: 'RECEIPT',
      documentSubtitle: '',
      showWatermark: false,
      watermarkText: 'PAID',
    },
    table: {
      showCode: false,
      showUnitPrice: true,
      zebraStripes: false,
      currencySymbol: '৳',
    },
    footer: {
      showNotes: true,
      showTerms: true,
      showSignatures: false,
      showQrCode: false,
      notesText: 'Thank you for visiting Cares Bangladesh.',
      termsText: 'Valid for scheduled clinical sessions.',
    },
    email: {
      bannerBg: '#18181b',
      buttonColor: '#18181b',
      buttonText: 'View Appointment',
      footerText: 'Cares Bangladesh · Basabo, Sabujbag, Dhaka',
    },
  },
  classic: {
    id: 'classic',
    name: 'Classic Clinical',
    description: 'Navy blue clinical style with formal serif accents',
    branding: {
      primaryColor: '#1e3a8a',
      secondaryColor: '#b45309',
      darkColor: '#1e293b',
      lightBgColor: '#f8fafc',
      fontFamily: 'Georgia, serif',
      borderRadius: '4px',
    },
    header: {
      logoHeight: 58,
      logoPlacement: 'left',
      showHeaderAccent: true,
      documentTitle: 'CLINICAL RECEIPT',
      documentSubtitle: 'Official Consultation & Therapy Statement',
      showWatermark: true,
      watermarkText: 'ORIGINAL',
    },
    table: {
      showCode: true,
      showUnitPrice: true,
      zebraStripes: true,
      currencySymbol: '৳',
    },
    footer: {
      showNotes: true,
      showTerms: true,
      showSignatures: true,
      showQrCode: true,
      notesText: 'Official clinical billing statement issued by Cares Bangladesh.',
      termsText: 'Sessions rescheduled with 24 hours advance notice carry forward.',
    },
    email: {
      bannerBg: '#1e3a8a',
      buttonColor: '#1e3a8a',
      buttonText: 'Confirm Schedule',
      footerText: 'Cares Bangladesh Clinical Administration · Dhaka',
    },
  },
  bold: {
    id: 'bold',
    name: 'Warm Care',
    description: 'Indigo & rose vibrant rounded style for families',
    branding: {
      primaryColor: '#4338ca',
      secondaryColor: '#db2777',
      darkColor: '#0f172a',
      lightBgColor: '#fdf4ff',
      fontFamily: 'Inter, sans-serif',
      borderRadius: '12px',
    },
    header: {
      logoHeight: 60,
      logoPlacement: 'right',
      showHeaderAccent: true,
      documentTitle: 'ASSESSMENT RECEIPT',
      documentSubtitle: 'Child Therapy & Early Learning Center',
      showWatermark: false,
      watermarkText: 'PAID',
    },
    table: {
      showCode: true,
      showUnitPrice: true,
      zebraStripes: true,
      currencySymbol: '৳',
    },
    footer: {
      showNotes: true,
      showTerms: true,
      showSignatures: true,
      showQrCode: true,
      notesText: 'Accept. Understand. Love — Cares Bangladesh.',
      termsText: 'Contact 01765-498585 for schedule adjustments.',
    },
    email: {
      bannerBg: '#4338ca',
      buttonColor: '#db2777',
      buttonText: 'Book Next Session',
      footerText: 'Cares Bangladesh · Middle Basabo, Dhaka 1214',
    },
  },
};

const SAMPLE_ITEMS = [
  { code: 'ST-01', title: 'Speech & Language Assessment', qty: 1, price: 0 },
  { code: 'OT-02', title: 'Occupational Therapy Session', qty: 4, price: 1200 },
  { code: 'ABA-03', title: 'ABA Behavior Consultation', qty: 2, price: 1500 },
];

// Renders a color picker input paired with a hex text input
const ColorField = ({ label, value, onChange }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-semibold text-foreground">{label}</label>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value || '#0E6E6A'}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-11 cursor-pointer rounded-md border border-input bg-transparent p-1"
      />
      <Input
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 flex-1 font-mono text-xs"
      />
    </div>
  </div>
);

// Manages invoice receipt and email template customization with live A4 and email previews
const TemplatesSettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [previewMode, setPreviewMode] = useState('invoice');
  const [config, setConfig] = useState(TEMPLATE_PRESETS.modern);

  useEffect(() => {
    const loadTemplates = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/api/v1/settings/templates');
        if (res.data?.data) {
          setConfig((prev) => ({
            ...prev,
            ...res.data.data,
            branding: { ...prev.branding, ...(res.data.data.branding || {}) },
            header: { ...prev.header, ...(res.data.data.header || {}) },
            table: { ...prev.table, ...(res.data.data.table || {}) },
            footer: { ...prev.footer, ...(res.data.data.footer || {}) },
            email: { ...prev.email, ...(res.data.data.email || {}) },
          }));
        }
      } catch (err) {
        toast.error('Failed to load template settings');
      } finally {
        setLoading(false);
      }
    };
    loadTemplates();
  }, []);

  const updateGroup = (group, patch) => {
    setConfig((prev) => ({
      ...prev,
      [group]: { ...prev[group], ...patch },
    }));
  };

  const applyPreset = (presetKey) => {
    const chosen = TEMPLATE_PRESETS[presetKey];
    if (!chosen) return;
    setConfig({ ...chosen, preset: presetKey });
    toast.info(`Applied "${chosen.name}" preset — click Save to persist.`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/api/v1/settings/templates', config);
      toast.success('Invoice & template settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save templates');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await apiClient.post('/api/v1/settings/templates/reset');
      if (res.data?.data) setConfig(res.data.data);
      else setConfig(TEMPLATE_PRESETS.modern);
      toast.success('Templates reset to default');
    } catch (err) {
      toast.error('Failed to reset templates');
    } finally {
      setResetting(false);
    }
  };

  const totalAmount = SAMPLE_ITEMS.reduce((acc, item) => acc + item.qty * item.price, 0);
  const currency = config.table.currencySymbol || '৳';

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="Invoice & Templates"
        subtitle="Customize assessment receipts, clinical invoices, and parent notification email branding."
        icon={LayoutTemplate}
        badge="TEMPLATES"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()} icon={Printer}>
              Print Preview
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={resetting}
              icon={RotateCcw}
            >
              Reset
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleSave} disabled={saving || loading}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              <span>{saving ? 'Saving...' : 'Save Templates'}</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-5">
          <Card className="border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-primary" />
                Template Presets
              </CardTitle>
              <CardDescription className="text-xs">Choose a starting visual style.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
              {Object.values(TEMPLATE_PRESETS).map((preset) => {
                const active = config.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={cn(
                      'cursor-pointer rounded-xl border p-3 text-left transition-all',
                      active
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/25'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <div className="mb-2 flex items-center gap-1.5">
                      <span
                        className="size-3.5 rounded-full"
                        style={{ backgroundColor: preset.branding.primaryColor }}
                      />
                      <span
                        className="size-3.5 rounded-full"
                        style={{ backgroundColor: preset.branding.secondaryColor }}
                      />
                    </div>
                    <p className="text-xs font-bold text-foreground">{preset.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Branding & Header</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <ColorField
                  label="Primary Color"
                  value={config.branding.primaryColor}
                  onChange={(v) => updateGroup('branding', { primaryColor: v })}
                />
                <ColorField
                  label="Accent Color"
                  value={config.branding.secondaryColor}
                  onChange={(v) => updateGroup('branding', { secondaryColor: v })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Document Title</label>
                  <Input
                    value={config.header.documentTitle}
                    onChange={(e) => updateGroup('header', { documentTitle: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Currency Symbol</label>
                  <Input
                    value={config.table.currencySymbol}
                    onChange={(e) => updateGroup('table', { currencySymbol: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Document Subtitle</label>
                <Input
                  value={config.header.documentSubtitle}
                  onChange={(e) => updateGroup('header', { documentSubtitle: e.target.value })}
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                  <span className="text-xs font-medium text-foreground">Header Accent Bar</span>
                  <Switch
                    checked={config.header.showHeaderAccent}
                    onCheckedChange={(v) => updateGroup('header', { showHeaderAccent: v })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                  <span className="text-xs font-medium text-foreground">Show Watermark</span>
                  <Switch
                    checked={config.header.showWatermark}
                    onCheckedChange={(v) => updateGroup('header', { showWatermark: v })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                  <span className="text-xs font-medium text-foreground">Zebra Table Stripes</span>
                  <Switch
                    checked={config.table.zebraStripes}
                    onCheckedChange={(v) => updateGroup('table', { zebraStripes: v })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                  <span className="text-xs font-medium text-foreground">Show Signature Line</span>
                  <Switch
                    checked={config.footer.showSignatures}
                    onCheckedChange={(v) => updateGroup('footer', { showSignatures: v })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Footer & Email Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Receipt Footer Note</label>
                <Textarea
                  rows={2}
                  value={config.footer.notesText}
                  onChange={(e) => updateGroup('footer', { notesText: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <ColorField
                  label="Email Banner Bg"
                  value={config.email.bannerBg}
                  onChange={(v) => updateGroup('email', { bannerBg: v })}
                />
                <ColorField
                  label="Email Button Color"
                  value={config.email.buttonColor}
                  onChange={(v) => updateGroup('email', { buttonColor: v })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Email Button Label</label>
                <Input
                  value={config.email.buttonText}
                  onChange={(e) => updateGroup('email', { buttonText: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 xl:col-span-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode('invoice')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
                previewMode === 'invoice'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              <FileText className="size-3.5" />
              Receipt / Invoice Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('email')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
                previewMode === 'email'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              <Mail className="size-3.5" />
              Email Notification Preview
            </button>
          </div>

          {previewMode === 'invoice' ? (
            <div
              className="relative overflow-hidden border border-border bg-white p-6 text-slate-900 shadow-sm sm:p-8"
              style={{
                fontFamily: config.branding.fontFamily,
                borderRadius: config.branding.borderRadius,
              }}
            >
              {config.header.showHeaderAccent && (
                <div
                  className="absolute inset-x-0 top-0 h-2"
                  style={{ backgroundColor: config.branding.primaryColor }}
                />
              )}

              {config.header.showWatermark && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06]">
                  <span className="rotate-[-24deg] text-6xl font-black tracking-widest uppercase">
                    {config.header.watermarkText || 'PAID'}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3">
                  <img
                    src={logoImg}
                    alt="Cares Bangladesh"
                    style={{ height: `${Math.min(72, Math.max(40, Number(config.header.logoHeight) || 56))}px` }}
                    className="w-auto object-contain"
                  />
                  <div>
                    <p className="text-base font-bold text-slate-900">Cares Bangladesh</p>
                    <p className="text-xs text-slate-500">Jhinuk, 117 Middle Basabo, Dhaka 1214</p>
                    <p className="text-xs text-slate-500">01765-498585 · caresbangladesh.com</p>
                  </div>
                </div>
                <div className="text-right">
                  <h3
                    className="text-xl font-extrabold tracking-tight"
                    style={{ color: config.branding.primaryColor }}
                  >
                    {config.header.documentTitle}
                  </h3>
                  {config.header.documentSubtitle && (
                    <p className="text-xs text-slate-500">{config.header.documentSubtitle}</p>
                  )}
                  <p className="mt-1 font-mono text-xs text-slate-600">Ref: CB-2026-0142</p>
                </div>
              </div>

              <div className="my-5 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-400 uppercase">Billed To</p>
                  <p className="mt-1 font-bold text-slate-800">Rahim Uddin (Guardian of Ariyan)</p>
                  <p className="text-slate-600">+8801712345678 · Basabo, Dhaka</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-400 uppercase">Date</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr
                    className="text-left text-white"
                    style={{ backgroundColor: config.branding.primaryColor }}
                  >
                    {config.table.showCode && <th className="px-3 py-2 font-semibold">Code</th>}
                    <th className="px-3 py-2 font-semibold">Service / Session</th>
                    <th className="px-3 py-2 text-center font-semibold">Qty</th>
                    {config.table.showUnitPrice && <th className="px-3 py-2 text-right font-semibold">Rate</th>}
                    <th className="px-3 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_ITEMS.map((item, i) => (
                    <tr
                      key={item.code}
                      className={cn(
                        'border-b border-slate-100',
                        config.table.zebraStripes && i % 2 === 1 && 'bg-slate-50'
                      )}
                    >
                      {config.table.showCode && <td className="px-3 py-2.5 font-mono text-slate-500">{item.code}</td>}
                      <td className="px-3 py-2.5 font-medium text-slate-800">{item.title}</td>
                      <td className="px-3 py-2.5 text-center">{item.qty}</td>
                      {config.table.showUnitPrice && (
                        <td className="px-3 py-2.5 text-right">
                          {item.price === 0 ? 'Free' : `${currency}${item.price.toLocaleString()}`}
                        </td>
                      )}
                      <td className="px-3 py-2.5 text-right font-semibold">
                        {item.price === 0 ? 'Free' : `${currency}${(item.qty * item.price).toLocaleString()}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 flex justify-end">
                <div className="w-56 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{currency}{totalAmount.toLocaleString()}</span>
                  </div>
                  <div
                    className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold"
                    style={{ color: config.branding.primaryColor }}
                  >
                    <span>Total Payable</span>
                    <span>{currency}{totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {config.footer.showNotes && config.footer.notesText && (
                <p className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  {config.footer.notesText}
                </p>
              )}

              {config.footer.showSignatures && (
                <div className="mt-8 flex items-end justify-between text-xs text-slate-500">
                  <div className="w-40 border-t border-slate-300 pt-1 text-center">Guardian Signature</div>
                  <div className="w-40 border-t border-slate-300 pt-1 text-center">Authorized Officer</div>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-white text-slate-900 shadow-sm">
              <div
                className="px-6 py-5 text-white"
                style={{ backgroundColor: config.email.bannerBg }}
              >
                <p className="text-lg font-bold">Cares Bangladesh</p>
                <p className="text-xs opacity-85">Assessment & Free Screening Confirmation</p>
              </div>
              <div className="space-y-4 p-6 text-sm text-slate-700">
                <p>Assalamu Alaikum,</p>
                <p>
                  Thank you for booking a Free Screening session at Cares Bangladesh. Our clinical coordinator will call you within 24 hours to finalize your convenient time slot.
                </p>
                <div className="pt-2">
                  <span
                    className="inline-block rounded-lg px-4 py-2 text-xs font-bold text-white"
                    style={{ backgroundColor: config.email.buttonColor }}
                  >
                    {config.email.buttonText}
                  </span>
                </div>
              </div>
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-500">
                {config.email.footerText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplatesSettingsPage;
