import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  FolderArchive,
  GalleryHorizontal,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';

const CMS_SECTIONS = [
  {
    id: 'brand-identity',
    title: 'Brand & Identity',
    description: 'Primary header logo, browser favicon, and social share thumbnail for caresbangladesh.com.',
    slots: [
      { key: 'logo', label: 'Website Header Logo', recommendedSize: '500 × 200 px (PNG / WebP)' },
      { key: 'favicon', label: 'Site Favicon Icon', recommendedSize: '64 × 64 px (PNG / ICO)' },
      { key: 'og-banner', label: 'Social Share Banner (OG)', recommendedSize: '1200 × 630 px' },
    ],
  },
  {
    id: 'promo-banners',
    title: 'Campaign & Promotional Banners',
    description: 'Featured landing page graphics, announcement banners, and screening campaign visuals.',
    slots: [
      { key: 'banner-main', label: 'Main Promo Banner', recommendedSize: '1200 × 400 px' },
      { key: 'banner-top', label: 'Top Announcement Banner', recommendedSize: '1920 × 120 px' },
      { key: 'screening-hero', label: 'Free Screening Campaign Visual', recommendedSize: '1080 × 1080 px' },
    ],
  },
];

// Resolves relative /uploads paths against API base URL for preview images
const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`;
  return url;
};

// Manages Cares Bangladesh CMS media slots and browsable uploaded media library
const CmsContentPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'library' ? 'library' : 'slots';

  const [slotsData, setSlotsData] = useState({});
  const [mediaList, setMediaList] = useState([]);
  const [mediaSearch, setMediaSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [slotsRes, mediaRes] = await Promise.all([
        apiClient.get('/api/v1/settings/cms-assets'),
        apiClient.get('/api/v1/images', { params: { limit: 60 } }).catch(() => ({ data: { data: [] } })),
      ]);
      setSlotsData(slotsRes.data?.data || {});
      const files = mediaRes.data?.data || mediaRes.data?.images || [];
      setMediaList(Array.isArray(files) ? files : []);
    } catch (err) {
      toast.error('Failed to load CMS content');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSlotUpload = async (e, slot) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds 10MB limit.');
      e.target.value = '';
      return;
    }

    setUploadingSlot(slot.key);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const uploadRes = await apiClient.post('/api/v1/images/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imageUrl = uploadRes.data?.data?.imageUrl || '';
      if (!imageUrl) throw new Error('Upload succeeded without an image URL');

      const saveRes = await apiClient.put('/api/v1/settings/cms-assets', {
        slotKey: slot.key,
        url: imageUrl,
        filename: file.name,
      });
      setSlotsData(saveRes.data?.data || {});
      toast.success(`${slot.label} updated successfully`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setUploadingSlot('');
      e.target.value = '';
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiClient.delete(`/api/v1/settings/cms-assets/${encodeURIComponent(deleteTarget.key)}`);
      setSlotsData(res.data?.data || {});
      toast.success(`${deleteTarget.label} cleared`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to clear asset slot');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = (key, url) => {
    navigator.clipboard?.writeText(url);
    setCopiedKey(key);
    toast.success('Asset URL copied');
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const filteredMedia = mediaList.filter((item) => {
    const name = String(item.filename || item.name || item.url || '').toLowerCase();
    return !mediaSearch.trim() || name.includes(mediaSearch.trim().toLowerCase());
  });

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="CMS Content & Media Assets"
        subtitle="Upload and manage brand logos, social banners, promotional assets, and uploaded site media."
        icon={FolderArchive}
        badge="STORE & CONTENT"
        actions={
          <div className="flex items-center gap-2">
            <Link to="/admin/settings/hero-slider">
              <Button variant="outline" size="sm">
                <GalleryHorizontal className="size-4" />
                <span>Hero Slider</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading} icon={RefreshCw}>
              Refresh
            </Button>
          </div>
        }
      />

      <div className="flex gap-2 border-b border-border">
        <button
          type="button"
          onClick={() => setSearchParams({}, { replace: true })}
          className={cn(
            'cursor-pointer border-b-2 px-4 py-2 text-xs font-bold transition-colors',
            activeTab === 'slots'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Brand & Banner Slots
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'library' }, { replace: true })}
          className={cn(
            'cursor-pointer border-b-2 px-4 py-2 text-xs font-bold transition-colors',
            activeTab === 'library'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Media Library ({mediaList.length})
        </button>
      </div>

      {activeTab === 'slots' ? (
        <div className="space-y-6">
          {CMS_SECTIONS.map((section) => (
            <Card key={section.id} className="border-border/70 shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold">{section.title}</CardTitle>
                <CardDescription className="text-xs">{section.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {section.slots.map((slot) => {
                  const asset = slotsData[slot.key];
                  const isUploading = uploadingSlot === slot.key;

                  return (
                    <div
                      key={slot.key}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/20 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-foreground">{slot.label}</h4>
                          <Badge variant="outline" className="text-[10px]">
                            {asset?.url ? 'Active' : 'Empty'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{slot.recommendedSize}</p>
                      </div>

                      <div className="flex h-32 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-background p-2">
                        {asset?.url ? (
                          <img
                            src={resolveMediaUrl(asset.url)}
                            alt={slot.label}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-muted-foreground/60">
                            <ImageIcon className="size-7" />
                            <span className="text-[11px]">No image uploaded</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90">
                          {isUploading ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <UploadCloud className="size-3.5" />
                          )}
                          <span>{isUploading ? 'Uploading...' : asset?.url ? 'Replace' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={isUploading}
                            onChange={(e) => handleSlotUpload(e, slot)}
                          />
                        </label>
                        {asset?.url && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopy(slot.key, asset.url)}
                              title="Copy URL"
                              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              {copiedKey === slot.key ? (
                                <Check className="size-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(slot)}
                              title="Clear slot"
                              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-border/70 shadow-xs">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Uploaded Media Library</CardTitle>
              <CardDescription className="text-xs">
                Browse files stored on the server and copy their public URLs.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
                placeholder="Search filenames..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          </CardHeader>
          <CardContent>
            {filteredMedia.length === 0 ? (
              <p className="py-12 text-center text-xs text-muted-foreground">No media files found.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredMedia.map((item, idx) => {
                  const rawUrl = item.url || item.path || '';
                  const label = item.filename || item.name || `media-${idx}`;
                  return (
                    <div
                      key={`${rawUrl}-${idx}`}
                      className="overflow-hidden rounded-lg border border-border bg-muted/20"
                    >
                      <div className="flex h-28 items-center justify-center bg-background p-2">
                        <img
                          src={resolveMediaUrl(rawUrl)}
                          alt={label}
                          className="max-h-full max-w-full object-contain"
                          loading="lazy"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 border-t border-border p-2">
                        <span className="truncate text-[11px] font-medium text-foreground" title={label}>
                          {label}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(rawUrl, rawUrl)}
                          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-muted"
                          title="Copy URL"
                        >
                          {copiedKey === rawUrl ? (
                            <Check className="size-3 text-emerald-600" />
                          ) : (
                            <Copy className="size-3 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title={`Clear "${deleteTarget?.label || ''}"?`}
        description="This removes the image from this CMS slot. You can upload a replacement at any time."
        confirmText="Clear Slot"
        cancelText="Cancel"
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default CmsContentPage;
