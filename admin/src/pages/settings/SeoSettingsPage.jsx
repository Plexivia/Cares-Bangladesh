import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  Save,
  Search,
  Share2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiClient } from '@/lib/api-client';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// Resolves relative /uploads image paths against API base URL for social card preview
const resolveOgImage = (src) => {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/uploads/')) return `${API_BASE_URL}${src}`;
  return src;
};

// Manages Search Engine Optimization, OpenGraph cards, and crawler rules for caresbangladesh.com
const SeoSettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [ogImage, setOgImage] = useState('');
  const [siteName, setSiteName] = useState('');
  const [twitterHandle, setTwitterHandle] = useState('');
  const [canonicalBaseUrl, setCanonicalBaseUrl] = useState('');
  const [robotsTxt, setRobotsTxt] = useState('');
  const [gscVerificationCode, setGscVerificationCode] = useState('');

  useEffect(() => {
    const loadSeo = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/api/v1/settings/seo');
        const seoData = res.data?.data || {};
        setMetaTitle(seoData.metaTitle || '');
        setMetaDescription(seoData.metaDescription || '');
        setKeywords(
          Array.isArray(seoData.keywords) ? seoData.keywords.join(', ') : seoData.keywords || ''
        );
        setOgImage(seoData.ogImage || '');
        setSiteName(seoData.siteName || 'Cares Bangladesh');
        setTwitterHandle(seoData.twitterHandle || '@caresbangladesh');
        setCanonicalBaseUrl(seoData.canonicalBaseUrl || 'https://caresbangladesh.com');
        setRobotsTxt(
          seoData.robotsTxt || 'User-agent: *\nAllow: /\nDisallow: /dashboard/\nDisallow: /api/'
        );
        setGscVerificationCode(seoData.gscVerificationCode || '');
      } catch (err) {
        toast.error('Failed to load SEO settings');
      } finally {
        setLoading(false);
      }
    };
    loadSeo();
  }, []);

  const handleUploadOg = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOg(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const res = await apiClient.post('/api/v1/images/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imageUrl = res.data?.data?.imageUrl || '';
      if (imageUrl) {
        setOgImage(imageUrl);
        toast.success('Social share image uploaded');
      }
    } catch (err) {
      toast.error('Failed to upload image');
    } finally {
      setUploadingOg(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.put('/api/v1/settings/seo', {
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        keywords: keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        ogImage: ogImage.trim(),
        siteName: siteName.trim(),
        twitterHandle: twitterHandle.trim(),
        canonicalBaseUrl: canonicalBaseUrl.trim(),
        robotsTxt: robotsTxt.trim(),
        gscVerificationCode: gscVerificationCode.trim(),
      });
      toast.success('SEO settings updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save SEO settings');
    } finally {
      setSaving(false);
    }
  };

  const displayUrl = canonicalBaseUrl || 'https://caresbangladesh.com';

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="General & SEO"
        subtitle="Configure default meta tags, search snippets, social share cards, and crawler indexing for caresbangladesh.com."
        icon={Search}
        badge="SEO"
        actions={
          <Badge
            variant="outline"
            className="flex items-center gap-1.5 border-emerald-500/30 px-3 py-1 text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="size-3.5" />
            Active Meta Headers
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-6">
            <Card className="border-border/70 shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold">Website Metadata</CardTitle>
                <CardDescription className="text-xs">
                  Primary title and description shown in Google search results.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Default Meta Title</label>
                    <span className="text-[10px] text-muted-foreground">{metaTitle.length}/60 chars</span>
                  </div>
                  <Input
                    placeholder="Cares Bangladesh | Occupational & Speech Therapy Center in Dhaka"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    disabled={loading}
                  />
                  <p className="text-[11px] text-muted-foreground">Recommended length: 50–60 characters.</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Default Meta Description</label>
                    <span className="text-[10px] text-muted-foreground">
                      {metaDescription.length}/160 chars
                    </span>
                  </div>
                  <Textarea
                    rows={3}
                    placeholder="Best Occupational, Speech & Language Therapy, ABA & Early Childhood Learning center in Dhaka."
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    disabled={loading}
                  />
                  <p className="text-[11px] text-muted-foreground">Recommended length: 140–160 characters.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Focus Keywords (Comma separated)
                  </label>
                  <Input
                    placeholder="Occupational Therapy, Speech Therapy, ABA Therapy, Dhaka"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold">Social Share & Indexing</CardTitle>
                <CardDescription className="text-xs">
                  OpenGraph cards and search engine crawler settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Site Name</label>
                    <Input
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Twitter / X Handle</label>
                    <Input
                      value={twitterHandle}
                      onChange={(e) => setTwitterHandle(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Canonical Base URL</label>
                  <Input
                    value={canonicalBaseUrl}
                    onChange={(e) => setCanonicalBaseUrl(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    OpenGraph Social Share Image URL
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={ogImage}
                      onChange={(e) => setOgImage(e.target.value)}
                      disabled={loading}
                      className="flex-1"
                    />
                    <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                      {uploadingOg ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Upload className="size-3.5" />
                      )}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingOg}
                        onChange={handleUploadOg}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Google Search Console Verification Code
                  </label>
                  <Input
                    placeholder="e.g. google-site-verification=xxxxxx"
                    value={gscVerificationCode}
                    onChange={(e) => setGscVerificationCode(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Robots.txt Rules</label>
                  <Textarea
                    rows={3}
                    className="font-mono text-xs"
                    value={robotsTxt}
                    onChange={(e) => setRobotsTxt(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={saving || loading}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                <span>{saving ? 'Saving...' : 'Save SEO Settings'}</span>
              </Button>
            </div>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card className="border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Eye className="size-4 text-primary" />
                <span>Google Search Result Preview</span>
              </CardTitle>
              <CardDescription className="text-xs">
                How Cares Bangladesh appears in Google search results.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 rounded-xl border border-border/80 bg-background p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Globe className="size-3.5 text-muted-foreground/70" />
                  <span className="truncate">{displayUrl}</span>
                </div>
                <h3 className="line-clamp-1 text-base font-medium text-blue-600 dark:text-blue-400">
                  {metaTitle || 'Cares Bangladesh | Occupational & Speech Therapy Center in Dhaka'}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {metaDescription ||
                    'Best Occupational, Speech & Language Therapy, ABA & Early Childhood Learning center in Dhaka Bangladesh.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Share2 className="size-4 text-primary" />
                <span>Social Share Card Preview</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Preview when links are shared on Facebook, WhatsApp, or LinkedIn.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
                <div className="flex aspect-video items-center justify-center overflow-hidden bg-muted">
                  {ogImage ? (
                    <img
                      src={resolveOgImage(ogImage)}
                      alt="OG Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
                      <Globe className="size-8 text-muted-foreground/50" />
                      <span className="text-[11px]">1200 × 630 px Social Banner</span>
                    </div>
                  )}
                </div>
                <div className="space-y-1 border-t border-border/60 bg-muted/30 p-3">
                  <p className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                    {displayUrl.replace(/^https?:\/\//, '')}
                  </p>
                  <p className="line-clamp-1 text-xs font-bold text-foreground">
                    {metaTitle || 'Cares Bangladesh'}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-muted-foreground">
                    {metaDescription || 'Accept. Understand. Love'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SeoSettingsPage;
