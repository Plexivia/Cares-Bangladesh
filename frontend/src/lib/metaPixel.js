import siteConfig from '@/data/siteConfig.json';
import { getApiBaseUrl } from '@/lib/api';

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

// Reads a browser cookie value by name
const readCookie = (name) => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : '';
};

// Returns the Meta click and browser identifiers used for attribution
export const getMetaBrowserIds = () => ({
  fbp: readCookie('_fbp'),
  fbc: readCookie('_fbc'),
});

// Generates a unique event_id shared between the browser pixel and the Conversions API
export const createMetaEventId = (eventName) => {
  const prefix = String(eventName || 'event').toLowerCase();
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

// Fires a standard Meta Pixel event when fbq is available on window
export const trackMetaEvent = (eventName, params, eventId = '') => {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function' || !eventName) {
    return;
  }
  const hasParams = params && Object.keys(params).length > 0;
  const options = eventId ? { eventID: eventId } : undefined;

  if (hasParams && options) {
    window.fbq('track', eventName, params, options);
    return;
  }
  if (hasParams) {
    window.fbq('track', eventName, params);
    return;
  }
  if (options) {
    window.fbq('track', eventName, {}, options);
    return;
  }
  window.fbq('track', eventName);
};

// Forwards an already-fired pixel event to the backend Conversions API bridge
export const sendMetaCapiEvent = async ({ eventName, eventId, customData = {}, user = {} }) => {
  if (typeof window === 'undefined' || !eventName) return { ok: false };
  const { fbp, fbc } = getMetaBrowserIds();

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/tracking/meta/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventName,
        eventId,
        eventSourceUrl: window.location.href,
        customData,
        user,
        fbp,
        fbc,
      }),
    });
    return { ok: res.ok };
  } catch (err) {
    return { ok: false };
  }
};

// Fires a standard event on the browser pixel and mirrors it server-side with a shared event_id
export const trackMetaConversion = async (eventName, { customData = {}, user = {} } = {}) => {
  const eventId = createMetaEventId(eventName);
  trackMetaEvent(eventName, customData, eventId);
  await sendMetaCapiEvent({ eventName, eventId, customData, user });
  return eventId;
};

// Fires a form conversion on the browser pixel only, because the backend sends the matching
// Conversions API event for the same submission using this identical event_id
export const trackMetaFormConversion = (eventName, customData = {}, eventId = '') => {
  trackMetaEvent(eventName, customData, eventId);
  return eventId;
};

// Fires a Meta Pixel PageView event on both the browser pixel and the Conversions API
export const trackMetaPageView = (customData = {}) => trackMetaConversion('PageView', { customData });

// Fires a ViewContent event for program, service and blog detail pages
export const trackMetaViewContent = (customData = {}) =>
  trackMetaConversion('ViewContent', { customData });

// Fires a Contact event when a visitor submits the contact form
export const trackMetaContact = (customData = {}, user = {}) =>
  trackMetaConversion('Contact', { customData, user });

// Fires a Schedule event when a parent submits an appointment or assessment booking
export const trackMetaSchedule = (customData = {}, user = {}) =>
  trackMetaConversion('Schedule', { customData, user });

// Fires a Lead event when a parent submits a lead or screening form
export const trackMetaLead = (customData = {}, user = {}) =>
  trackMetaConversion('Lead', { customData, user });

// Fires a Purchase event for a paid conversion confirmed in the browser
export const trackMetaPurchase = (customData = {}, user = {}) =>
  trackMetaConversion('Purchase', { customData, user });
