import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mail,
  Save,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

const SECTIONS = [
  { id: 'profile', label: 'Business Profile', icon: Building2 },
  { id: 'branding', label: 'Brand Logo & Favicon', icon: ImageIcon },
  { id: 'social', label: 'Website & Social Links', icon: Globe },
  { id: 'forwarding', label: 'Lead Email Forwarding', icon: Mail },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Resolves relative /uploads paths against API base URL for preview rendering
const resolveAssetUrl = (src) => {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/uploads/')) return `${API_BASE_URL}${src}`;
  return src;
};

// General Settings page managing business profile, brand logos, social links, and lead forwarding
const BusinessSettingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [form, setForm] = useState({
    name: 'Cares Bangladesh',
    tagline: 'Accept. Understand. Love',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    workingHours: '',
    websiteUrl: '',
    facebookUrl: '',
    youtubeUrl: '',
    instagramUrl: '',
    linkedinUrl: '',
    forwardEmailsText: '',
    logoUrl: '',
    faviconUrl: '',
  });

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/api/v1/settings/business');
        const data = res.data?.data || {};
        setForm({
          name: data.name || 'Cares Bangladesh',
          tagline: data.tagline || '',
          phone: data.phone || '',
          whatsapp: data.whatsapp || '',
          email: data.email || '',
          address: data.address || '',
          workingHours: data.workingHours || '',
          websiteUrl: data.websiteUrl || '',
          facebookUrl: data.facebookUrl || '',
          youtubeUrl: data.youtubeUrl || '',
          instagramUrl: data.instagramUrl || '',
          linkedinUrl: data.linkedinUrl || '',
          forwardEmailsText: Array.isArray(data.forwardEmails) ? data.forwardEmails.join(', ') : '',
          logoUrl: data.logoUrl || '',
          faviconUrl: data.faviconUrl || '',
        });
      } catch (err) {
        toast.error('Failed to load general business settings');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const handleUploadAsset = async (e, fieldKey) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const body = new FormData();
      body.append('image', file);
      const res = await apiClient.post('/api/v1/images/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imageUrl = res.data?.data?.imageUrl || '';
      if (imageUrl) {
        setForm((prev) => ({ ...prev, [fieldKey]: imageUrl }));
        toast.success('Image uploaded. Click Save Changes to apply.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingField('');
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const emailList = form.forwardEmailsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const invalidEmails = emailList.filter((addr) => !EMAIL_RE.test(addr));
    if (invalidEmails.length > 0) {
      toast.error(`Invalid email address: ${invalidEmails.join(', ')}`);
      return;
    }

    setSaving(true);
    try {
      await apiClient.put('/api/v1/settings/business', {
        name: form.name,
        tagline: form.tagline,
        phone: form.phone,
        whatsapp: form.whatsapp,
        email: form.email,
        address: form.address,
        workingHours: form.workingHours,
        websiteUrl: form.websiteUrl,
        facebookUrl: form.facebookUrl,
        youtubeUrl: form.youtubeUrl,
        instagramUrl: form.instagramUrl,
        linkedinUrl: form.linkedinUrl,
        forwardEmails: emailList,
        logoUrl: form.logoUrl,
        faviconUrl: form.faviconUrl,
      });
      toast.success('General settings saved successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save general settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="General Settings"
        subtitle="Manage Cares Bangladesh business profile, branding assets, social channels, and lead email forwarding."
        icon={Building2}
        badge="BUSINESS"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <div className="space-y-1 rounded-xl border border-border bg-card p-2">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveTab(sec.id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6 lg:col-span-9">
          {activeTab === 'profile' && (
            <Card className="border-border/70 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Organization Information</CardTitle>
                <CardDescription className="text-xs">
                  Core contact details displayed across Cares Bangladesh web pages and assessment receipts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Organization Name</label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Tagline</label>
                    <Input
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Primary Phone</label>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">WhatsApp Number (Country Code)</label>
                    <Input
                      placeholder="8801765498585"
                      value={form.whatsapp}
                      onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Support Email</label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Working Hours</label>
                    <Input
                      value={form.workingHours}
                      onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Center Address</label>
                  <Textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    disabled={loading}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'branding' && (
            <Card className="border-border/70 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Brand Logo & Favicon</CardTitle>
                <CardDescription className="text-xs">
                  Synced automatically to the live Cares Bangladesh storefront navbar, footer, and browser tab icon.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-border p-4">
                  <p className="text-xs font-bold text-foreground">Website Header Logo</p>
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-muted/30 p-3">
                    {form.logoUrl ? (
                      <img
                        src={resolveAssetUrl(form.logoUrl)}
                        alt="Website Logo"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">No logo set</span>
                    )}
                  </div>
                  <Input
                    value={form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="/uploads/..."
                    className="text-xs"
                  />
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                    {uploadingField === 'logoUrl' ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    <span>{uploadingField === 'logoUrl' ? 'Uploading...' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadAsset(e, 'logoUrl')}
                    />
                  </label>
                </div>

                <div className="space-y-3 rounded-xl border border-border p-4">
                  <p className="text-xs font-bold text-foreground">Site Favicon</p>
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-muted/30 p-3">
                    {form.faviconUrl ? (
                      <img
                        src={resolveAssetUrl(form.faviconUrl)}
                        alt="Favicon"
                        className="size-14 object-contain"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">No favicon set</span>
                    )}
                  </div>
                  <Input
                    value={form.faviconUrl}
                    onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
                    placeholder="/uploads/..."
                    className="text-xs"
                  />
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                    {uploadingField === 'faviconUrl' ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    <span>{uploadingField === 'faviconUrl' ? 'Uploading...' : 'Upload Favicon'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadAsset(e, 'faviconUrl')}
                    />
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'social' && (
            <Card className="border-border/70 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Website & Social Profiles</CardTitle>
                <CardDescription className="text-xs">
                  Public URLs for your website and official social pages.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">Website URL</label>
                  <Input
                    value={form.websiteUrl}
                    onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Facebook Page URL</label>
                  <Input
                    value={form.facebookUrl}
                    onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">YouTube Channel URL</label>
                  <Input
                    value={form.youtubeUrl}
                    onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Instagram URL</label>
                  <Input
                    value={form.instagramUrl}
                    onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">LinkedIn URL</label>
                  <Input
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    disabled={loading}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'forwarding' && (
            <Card className="border-border/70 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Lead & Inquiry Email Forwarding</CardTitle>
                <CardDescription className="text-xs">
                  Whenever a parent submits the Free Screening or Assessment form, send a copy of the notification email to these addresses in addition to contact@caresbangladesh.com.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Forward To (Comma separated)</label>
                <Input
                  placeholder="e.g. director@caresbangladesh.com, counselor@gmail.com"
                  value={form.forwardEmailsText}
                  onChange={(e) => setForm({ ...form, forwardEmailsText: e.target.value })}
                  disabled={loading}
                />
                <p className="text-[11px] text-muted-foreground">
                  Separate multiple email addresses with commas. Leave empty to send only to the default center inbox.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end border-t border-border/60 pt-4">
            <Button type="submit" variant="primary" disabled={saving || loading}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BusinessSettingsPage;
