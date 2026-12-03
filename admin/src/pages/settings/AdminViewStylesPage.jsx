import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import {
  BACKGROUND_PRESETS,
  COLOR_PRESETS,
  RADIUS_OPTIONS,
  applyAppearance,
  isValidColor,
  readStoredAppearance,
  saveStoredAppearance,
} from '@/lib/appearance';
import { PageTitle } from '@/components/layout/PageTitle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const DEFAULT_COLOR = COLOR_PRESETS[0].value;
const DEFAULT_RADIUS = RADIUS_OPTIONS[2].value;

// Admin View Styles page ported from Surokkha.store for live dashboard theming
const AdminViewStylesPage = () => {
  const initial = readStoredAppearance() || {};
  const [savedState, setSavedState] = useState({
    primaryColor: initial.primaryColor || '',
    radius: initial.radius || '',
    background: initial.background || '',
  });
  const [color, setColor] = useState(initial.primaryColor || '');
  const [radius, setRadius] = useState(initial.radius || '');
  const [background, setBackground] = useState(initial.background || '');
  const [isSaving, setIsSaving] = useState(false);

  const savedRef = useRef(savedState);
  savedRef.current = savedState;

  useEffect(() => {
    const loadSaved = async () => {
      try {
        const res = await apiClient.get('/api/v1/settings/appearance');
        const dbData = res.data?.data;
        if (dbData) {
          const next = {
            primaryColor: dbData.primaryColor || '',
            radius: dbData.radius || '',
            background: dbData.background || '',
          };
          setSavedState(next);
          setColor(next.primaryColor);
          setRadius(next.radius);
          setBackground(next.background);
          saveStoredAppearance(next);
          applyAppearance(next);
        }
      } catch {}
    };
    loadSaved();
  }, []);

  useEffect(() => {
    applyAppearance({ primaryColor: color, radius, background });
  }, [color, radius, background]);

  useEffect(() => () => applyAppearance(savedRef.current), []);

  const effectiveColor = color || DEFAULT_COLOR;
  const hasChanges =
    color !== savedState.primaryColor ||
    radius !== savedState.radius ||
    background !== savedState.background;
  const customBackground = isValidColor(background) ? background : '';

  const handleSave = async () => {
    if (color && !isValidColor(color)) {
      toast.error('Enter the brand colour as a hex code like #0e6e6a');
      return;
    }
    setIsSaving(true);
    const next = { primaryColor: color, radius, background };
    try {
      await apiClient.put('/api/v1/settings/appearance', next);
      setSavedState(next);
      saveStoredAppearance(next);
      applyAppearance(next);
      toast.success('Admin View Styles saved');
    } catch (err) {
      setSavedState(next);
      saveStoredAppearance(next);
      applyAppearance(next);
      toast.success('Admin View Styles saved locally');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setColor('');
    setRadius('');
    setBackground('');
  };

  return (
    <div className="space-y-6 pb-12">
      <PageTitle
        title="Admin View Styles"
        subtitle="Customize brand colour, background tone, and corner style across the admin dashboard."
        icon={Sparkles}
        badge="APPEARANCE"
      />

      <Card className="w-full border shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Palette className="size-5 text-primary" />
            Appearance
          </CardTitle>
          <CardDescription className="text-xs">
            Changes preview live across the entire dashboard and stay persisted once saved.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-8">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Brand colour</h3>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active = effectiveColor.toLowerCase() === preset.value.toLowerCase();
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setColor(preset.value)}
                    title={preset.name}
                    aria-label={preset.name}
                    aria-pressed={active}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border-2 transition-transform hover:scale-105"
                    style={{
                      backgroundColor: preset.value,
                      borderColor: active ? 'var(--foreground)' : 'transparent',
                    }}
                  >
                    {active && <Check className="size-4 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={isValidColor(effectiveColor) ? effectiveColor : DEFAULT_COLOR}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                aria-label="Custom colour"
              />
              <Input
                value={color}
                placeholder={DEFAULT_COLOR}
                onChange={(e) => setColor(e.target.value.trim())}
                className="h-9 w-32 font-mono text-xs"
                maxLength={7}
              />
              {color && !isValidColor(color) && (
                <span className="text-xs text-destructive">Use a hex code like #0e6e6a</span>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Background colour</h3>
            <div className="flex flex-wrap gap-2">
              {BACKGROUND_PRESETS.map((preset) => {
                const active = (background || 'neutral') === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setBackground(preset.key)}
                    aria-pressed={active}
                    className={`flex w-24 cursor-pointer flex-col items-center gap-2 rounded-md border p-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span className="flex h-7 w-16 overflow-hidden rounded border border-border">
                      <span
                        className="w-1/2"
                        style={{
                          background:
                            preset.light || `color-mix(in oklch, #ffffff, ${effectiveColor} 6%)`,
                        }}
                      />
                      <span
                        className="w-1/2"
                        style={{
                          background:
                            preset.dark || `color-mix(in oklch, #0f0f10, ${effectiveColor} 12%)`,
                        }}
                      />
                    </span>
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customBackground || '#ffffff'}
                onChange={(e) => setBackground(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                aria-label="Custom background colour"
              />
              <Input
                value={customBackground}
                placeholder="Custom #ffffff"
                onChange={(e) => setBackground(e.target.value.trim())}
                className="h-9 w-32 font-mono text-xs"
                maxLength={7}
              />
              <span className="text-xs text-muted-foreground">
                Custom colour applies in light and dark mode
              </span>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Corner style</h3>
            <div className="flex flex-wrap gap-2">
              {RADIUS_OPTIONS.map((option) => {
                const active = (radius || DEFAULT_RADIUS) === option.value;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setRadius(option.value)}
                    aria-pressed={active}
                    className={`flex w-24 cursor-pointer flex-col items-center gap-2 border p-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                    style={{ borderRadius: option.value }}
                  >
                    <span
                      className="h-7 w-12 border-2 border-primary/60"
                      style={{ borderRadius: option.value }}
                    />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Preview</h3>
            <div className="flex flex-wrap items-center gap-3 rounded-lg border p-4">
              <Button size="sm">Primary button</Button>
              <Button size="sm" variant="outline">
                Outline
              </Button>
              <Button size="sm" variant="cancel">
                Cancel
              </Button>
              <Button size="sm" variant="destructive">
                Delete
              </Button>
              <Button size="sm" variant="reset">
                Reset
              </Button>
              <Badge>Badge</Badge>
              <Input placeholder="Input field" className="h-8 w-40 text-xs" readOnly />
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSave} disabled={isSaving || !hasChanges} className="gap-2">
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              Save appearance
            </Button>
            <Button
              variant="reset"
              onClick={handleReset}
              disabled={isSaving || (!color && !radius && !background)}
              className="gap-2"
            >
              <RotateCcw className="size-4" />
              Reset to default
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminViewStylesPage;
