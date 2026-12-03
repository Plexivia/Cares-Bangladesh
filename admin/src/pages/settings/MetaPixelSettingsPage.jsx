import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';

const DEFAULT_EVENTS = {
  pageView: true,
  viewContent: true,
  contact: true,
  schedule: true,
  lead: true,
  purchase: true,
};

// Standard Meta events this integration fires on both the browser pixel and the Conversions API
const EVENT_DEFINITIONS = [
  {
    key: 'pageView',
    label: 'PageView',
    description: 'Fires on every storefront page load and client-side route change.',
  },
  {
    key: 'viewContent',
    label: 'ViewContent',
    description: 'Fires on program, service and article detail pages after 0.8s of dwell time.',
  },
  {
    key: 'contact',
    label: 'Contact',
    description: 'Fires when a visitor submits the location and contact enquiry form.',
  },
  {
    key: 'schedule',
    label: 'Schedule (Appointment)',
    description: 'Fires when a parent submits the assessment booking page or modal.',
  },
  {
    key: 'lead',
    label: 'Lead',
    description: 'Fires when a parent completes the Bangla free-screening lead form.',
  },
  {
    key: 'purchase',
    label: 'Purchase (Paid Lead)',
    description: 'Server-side only: fires once when a lead is marked Paid in the Leads dashboard.',
  },
];

// Manages Meta Pixel dataset ID, Conversions API credentials, tracking toggles, and live CAPI verification
const MetaPixelSettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [pixelId, setPixelId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [testEventCode, setTestEventCode] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [enableBrowserPixel, setEnableBrowserPixel] = useState(true);
  const [enableCapi, setEnableCapi] = useState(true);
  const [advancedMatching, setAdvancedMatching] = useState(true);
  const [events, setEvents] = useState(DEFAULT_EVENTS);
  const [purchaseValue, setPurchaseValue] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [lastTestStatus, setLastTestStatus] = useState('untested');
  const [lastTestMessage, setLastTestMessage] = useState('');

  const loadPixelSettings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/v1/settings/meta-pixel');
      const data = res.data?.data || {};
      setPixelId(data.pixelId || '');
      setAccessToken(data.accessToken || '');
      setTestEventCode(data.testEventCode || '');
      setIsEnabled(data.isEnabled !== false);
      setEnableBrowserPixel(data.enableBrowserPixel !== false);
      setEnableCapi(data.enableCapi !== false);
      setAdvancedMatching(data.advancedMatching !== false);
      setEvents({ ...DEFAULT_EVENTS, ...(data.events || {}) });
      setPurchaseValue(data.purchaseValue ? String(data.purchaseValue) : '');
      setCurrency(data.currency || 'BDT');
      setLastTestStatus(data.lastTestStatus || 'untested');
      setLastTestMessage(data.lastTestMessage || '');
    } catch (err) {
      toast.error('Failed to load Meta Pixel settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPixelSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.put('/api/v1/settings/meta-pixel', {
        pixelId: pixelId.trim(),
        accessToken: accessToken.trim(),
        testEventCode: testEventCode.trim(),
        isEnabled,
        enableBrowserPixel,
        enableCapi,
        advancedMatching,
        events,
        purchaseValue: Number(purchaseValue) || 0,
        currency: currency.trim().toUpperCase() || 'BDT',
      });
      toast.success('Meta Pixel settings updated successfully');
      loadPixelSettings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save Meta Pixel settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!pixelId.trim() || !accessToken.trim()) {
      toast.error('Pixel ID and Conversions API Access Token are required to test connection');
      return;
    }
    setTesting(true);
    try {
      const res = await apiClient.post('/api/v1/settings/meta-pixel/test', {
        pixelId: pixelId.trim(),
        accessToken: accessToken.trim(),
        testEventCode: testEventCode.trim(),
      });
      toast.success(res.data?.message || 'Meta Conversions API connection verified!');
      loadPixelSettings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to verify Meta CAPI connection');
      loadPixelSettings();
    } finally {
      setTesting(false);
    }
  };

  const toggleEvent = (key, value) => {
    setEvents((prev) => ({ ...prev, [key]: value }));
  };

  const renderStatusBadge = () => {
    if (lastTestStatus === 'connected') {
      return (
        <Badge className="flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-3.5" />
          Connected & Verified
        </Badge>
      );
    }
    if (lastTestStatus === 'failed') {
      return (
        <Badge variant="destructive" className="flex items-center gap-1.5 px-3 py-1">
          <AlertCircle className="size-3.5" />
          Connection Failed
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1 text-muted-foreground">
        <Activity className="size-3.5 text-primary" />
        Untested
      </Badge>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="Meta Pixel & Conversions API (CAPI)"
        subtitle="Manage the Meta Pixel dataset ID and Conversions API credentials for caresbangladesh.com."
        icon={Share2}
        badge="MARKETING"
      />

      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-50/40 p-4 sm:flex-row sm:items-center dark:bg-emerald-950/20">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              CB
            </div>
            <div className="min-w-0">
              <h4 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                <span className="truncate">caresbangladesh.com</span>
                <Badge
                  variant="outline"
                  className="shrink-0 border-emerald-200 bg-emerald-100/60 text-[11px] text-emerald-700 dark:bg-emerald-900/40"
                >
                  Pixel + CAPI · 6 Events
                </Badge>
              </h4>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {lastTestMessage || 'PageView, ViewContent, Contact, Schedule, Lead & Purchase synced on pixel + CAPI.'}
              </p>
            </div>
          </div>
          <div className="shrink-0">{renderStatusBadge()}</div>
        </div>

        <Card className="border-border/70 shadow-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Pixel & CAPI Credentials</CardTitle>
            <CardDescription className="text-xs">
              Enter your Meta Pixel ID and Conversions API Access Token from Meta Events Manager.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Meta Pixel / Dataset ID</label>
              <Input
                placeholder="e.g. 4549564621950252"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                disabled={loading}
              />
              <p className="text-[11px] text-muted-foreground">
                Active dataset ID injected on caresbangladesh.com and /free-screening.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Conversions API Access Token</label>
              <Input
                type="password"
                placeholder="EAAB..."
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                disabled={loading}
              />
              <p className="text-[11px] text-muted-foreground">
                Required for server-side Lead CAPI events when parents submit the screening form.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Test Event Code (Optional)</label>
              <Input
                placeholder="e.g. TEST67890"
                value={testEventCode}
                onChange={(e) => setTestEventCode(e.target.value)}
                disabled={loading}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Tracking Options</CardTitle>
            <CardDescription className="text-xs">
              Configure browser pixel and server-side Conversions API event pipelines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">Master Tracking Toggle</p>
                <p className="text-[11px] text-muted-foreground">
                  Enable or pause all Meta Pixel tracking for caresbangladesh.com.
                </p>
              </div>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">Browser Pixel (fbq)</p>
                <p className="text-[11px] text-muted-foreground">
                  Inject fbq script for PageView and Lead events in visitor browsers.
                </p>
              </div>
              <Switch checked={enableBrowserPixel} onCheckedChange={setEnableBrowserPixel} />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">Conversions API (CAPI)</p>
                <p className="text-[11px] text-muted-foreground">
                  Send server-side Lead events directly from the backend for iOS 14+ resiliency.
                </p>
              </div>
              <Switch checked={enableCapi} onCheckedChange={setEnableCapi} />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">Advanced Customer Matching</p>
                <p className="text-[11px] text-muted-foreground">
                  Hash parent phone, email, and name with SHA-256 to improve Meta Event Match Quality.
                </p>
              </div>
              <Switch checked={advancedMatching} onCheckedChange={setAdvancedMatching} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Standard Event Tracking</CardTitle>
            <CardDescription className="text-xs">
              Each event below is sent twice with one shared event_id: once from the browser pixel and once
              from the server-side Conversions API, so Meta deduplicates them automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {EVENT_DEFINITIONS.map(({ key, label, description }) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3"
              >
                <div className="min-w-0 space-y-0.5 pr-3">
                  <p className="text-xs font-semibold text-foreground">{label}</p>
                  <p className="text-[11px] text-muted-foreground">{description}</p>
                </div>
                <Switch
                  checked={events[key] !== false}
                  onCheckedChange={(value) => toggleEvent(key, value)}
                  disabled={loading}
                />
              </div>
            ))}

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Default Purchase Value</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 3000"
                  value={purchaseValue}
                  onChange={(e) => setPurchaseValue(e.target.value)}
                  disabled={loading}
                />
                <p className="text-[11px] text-muted-foreground">
                  Used for the Purchase event when a paid lead has no amount recorded.
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Currency</label>
                <Input
                  placeholder="BDT"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={loading}
                />
                <p className="text-[11px] text-muted-foreground">
                  ISO currency code reported with Purchase events.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleTestConnection}
            disabled={testing || !pixelId.trim() || !accessToken.trim()}
          >
            <RefreshCw className={`size-4 ${testing ? 'animate-spin' : ''}`} />
            <span>{testing ? 'Testing...' : 'Test CAPI Connection'}</span>
          </Button>

          <Button type="submit" variant="primary" disabled={saving || loading}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            <span>{saving ? 'Saving...' : 'Save Meta Settings'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MetaPixelSettingsPage;
