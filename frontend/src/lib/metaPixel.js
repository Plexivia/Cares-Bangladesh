import siteConfig from '@/data/siteConfig.json';

// Normalizes a Meta Pixel ID to a clean numeric string
export const normalizeMetaPixelId = (rawId) => {
  const cleaned = String(rawId || '').trim();
  return /^\d+$/.test(cleaned) ? cleaned : '';
};

// Resolves configured Meta Pixel ID from environment variables or site configuration
export const getMetaPixelId = () => {
  return normalizeMetaPixelId(
    process.env.META_PIXEL_ID ||
      process.env.NEXT_PUBLIC_META_PIXEL_ID ||
      siteConfig.metaPixelId ||
      ''
  );
};

// Fires a standard Meta Pixel event when fbq is available on window
export const trackMetaEvent = (eventName, params) => {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function' || !eventName) {
    return;
  }
  if (params && Object.keys(params).length > 0) {
    window.fbq('track', eventName, params);
    return;
  }
  window.fbq('track', eventName);
};

// Fires a Meta Pixel PageView event
export const trackMetaPageView = () => {
  trackMetaEvent('PageView');
};

// Fires a Meta Pixel Lead event with optional metadata
export const trackMetaLead = (params = {}) => {
  trackMetaEvent('Lead', params);
};
