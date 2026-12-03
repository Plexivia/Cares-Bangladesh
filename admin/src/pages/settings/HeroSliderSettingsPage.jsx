import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit2,
  GalleryHorizontal,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiClient } from '@/lib/api-client';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';

const EMPTY_SLIDE = {
  title: '',
  subtitle: '',
  imageUrl: '',
  buttonText: '',
  buttonLink: '',
  order: 0,
  isActive: true,
};

// Resolves uploaded slide paths against API base URL for preview images
const resolveSlideImage = (src) => {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/uploads/')) return `${API_BASE_URL}${src}`;
  return src;
};

// Hero Slider manager supporting image uploads, ordering, active toggle, and live slide previews
const HeroSliderSettingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sliders, setSliders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState(EMPTY_SLIDE);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSliders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/v1/home-slider');
      setSliders(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error('Failed to load hero slides');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSliders();
  }, [fetchSliders]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingId(null);
      setFormData(EMPTY_SLIDE);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const res = await apiClient.post('/api/v1/images/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imageUrl = res.data?.data?.imageUrl || '';
      if (imageUrl) {
        setFormData((prev) => ({ ...prev, imageUrl }));
        toast.success('Slide image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.imageUrl.trim()) {
      toast.error('Slide title and image are required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        order: Number(formData.order) || 0,
      };
      if (editingId) {
        await apiClient.put(`/api/v1/home-slider/${editingId}`, payload);
        toast.success('Hero slide updated');
      } else {
        await apiClient.post('/api/v1/home-slider', payload);
        toast.success('Hero slide added');
      }
      setFormData(EMPTY_SLIDE);
      setEditingId(null);
      fetchSliders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save slide');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (slide) => {
    setEditingId(slide.id || slide._id);
    setFormData({
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      imageUrl: slide.imageUrl || '',
      buttonText: slide.buttonText || '',
      buttonLink: slide.buttonLink || '',
      order: slide.order ?? 0,
      isActive: slide.isActive !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id || deleteTarget._id;
    setDeleting(true);
    try {
      await apiClient.delete(`/api/v1/home-slider/${id}`);
      toast.success('Hero slide deleted');
      setDeleteTarget(null);
      if (editingId === id) {
        setEditingId(null);
        setFormData(EMPTY_SLIDE);
      }
      fetchSliders();
    } catch (err) {
      toast.error('Failed to delete slide');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="Hero Slider"
        subtitle="Manage homepage hero carousel slides, headlines, CTA links, and display order."
        icon={GalleryHorizontal}
        badge="STORE & CONTENT"
        actions={
          <Button variant="outline" size="sm" onClick={fetchSliders} disabled={loading} icon={RefreshCw}>
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="h-fit border-border/70 shadow-xs lg:col-span-5">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Plus className="size-4 text-primary" />
              {editingId ? 'Edit Hero Slide' : 'Add New Hero Slide'}
            </CardTitle>
            <CardDescription className="text-xs">
              Recommended banner aspect ratio: 1920 × 700 px.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Headline / Title *</label>
                <Input
                  required
                  placeholder="e.g. Empowering Every Child's Potential"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Subtitle</label>
                <Input
                  placeholder="Short supporting message"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Slide Image *</label>
                {formData.imageUrl && (
                  <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
                    <img
                      src={resolveSlideImage(formData.imageUrl)}
                      alt="Slide preview"
                      className="h-32 w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    required
                    placeholder="/uploads/... or https://..."
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    className="flex-1 text-xs"
                  />
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                    {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploading}
                      onChange={handleUploadImage}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Button Text</label>
                  <Input
                    placeholder="e.g. Book Assessment"
                    value={formData.buttonText}
                    onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Button Link</label>
                  <Input
                    placeholder="e.g. /book-a-tour"
                    value={formData.buttonLink}
                    onChange={(e) => setFormData({ ...formData, buttonLink: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/20 p-3">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-foreground">Order</label>
                  <Input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: e.target.value })}
                    className="h-8 w-20 text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">Active</span>
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <Button type="submit" variant="primary" disabled={saving || uploading} className="flex-1">
                  {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>{editingId ? 'Update Slide' : 'Save Slide'}</span>
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingId(null);
                      setFormData(EMPTY_SLIDE);
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <Card className="p-10 text-center text-xs text-muted-foreground">Loading slides...</Card>
          ) : sliders.length === 0 ? (
            <Card className="p-10 text-center text-xs text-muted-foreground">
              No hero slides created yet. Add your first slide on the left.
            </Card>
          ) : (
            sliders.map((slide) => {
              const id = slide.id || slide._id;
              return (
                <Card key={id} className="overflow-hidden border-border/70 shadow-xs">
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <img
                      src={resolveSlideImage(slide.imageUrl)}
                      alt={slide.title}
                      className="h-24 w-full shrink-0 rounded-lg border border-border object-cover sm:w-40"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate text-sm font-bold text-foreground">{slide.title}</h4>
                        <Badge
                          variant={slide.isActive !== false ? 'default' : 'outline'}
                          className="text-[10px]"
                        >
                          {slide.isActive !== false ? 'Active' : 'Hidden'}
                        </Badge>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          Order #{slide.order ?? 0}
                        </span>
                      </div>
                      {slide.subtitle && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">{slide.subtitle}</p>
                      )}
                      {slide.buttonText && (
                        <p className="text-[11px] font-medium text-primary">
                          CTA: {slide.buttonText} → {slide.buttonLink || '#'}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button type="button" variant="outline" size="icon-sm" onClick={() => handleEdit(slide)}>
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="cancel"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(slide)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Delete Hero Slide?"
        description={`Are you sure you want to remove "${deleteTarget?.title || ''}"?`}
        confirmText="Delete Slide"
        cancelText="Cancel"
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default HeroSliderSettingsPage;
