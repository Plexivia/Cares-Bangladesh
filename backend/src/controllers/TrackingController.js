import {
  SUPPORTED_META_EVENTS,
  getMetaPixelConfig,
  isMetaEventEnabled,
  sendMetaCapiEvent,
} from "../services/metaCapi.service.js";

const MAX_EVENT_ID_LENGTH = 120;
const MAX_STRING_LENGTH = 300;

// Trims and length-caps an untrusted string field coming from the public storefront
const clean = (value, max = MAX_STRING_LENGTH) => String(value ?? "").trim().slice(0, max);

// Keeps only the Meta custom_data keys this integration supports, with safe types
const sanitizeCustomData = (raw = {}) => {
  const out = {};
  const allowedStrings = [
    "content_name",
    "content_category",
    "content_type",
    "content_ids",
    "search_string",
    "status",
  ];

  allowedStrings.forEach((key) => {
    const value = raw[key];
    if (Array.isArray(value)) {
      const list = value.map((item) => clean(item, 120)).filter(Boolean).slice(0, 20);
      if (list.length) out[key] = list;
      return;
    }
    const str = clean(value, 200);
    if (str) out[key] = str;
  });

  const value = Number(raw.value);
  if (Number.isFinite(value) && value > 0) out.value = value;

  const currency = clean(raw.currency, 8).toUpperCase();
  if (currency) out.currency = currency;

  return out;
};

// Receives a browser pixel event and mirrors it through the server-side Conversions API
export const trackMetaEvent = async (req, res, next) => {
  try {
    const eventName = clean(req.body?.eventName, 40);
    if (!SUPPORTED_META_EVENTS.includes(eventName)) {
      return res.status(400).json({
        status: "error",
        message: "Unsupported Meta event name.",
      });
    }

    const config = await getMetaPixelConfig();
    if (!isMetaEventEnabled(config, eventName)) {
      return res.json({
        status: "success",
        message: "Event skipped: Conversions API disabled for this event.",
        data: { skipped: true },
      });
    }

    const result = await sendMetaCapiEvent({
      eventName,
      eventId: clean(req.body?.eventId, MAX_EVENT_ID_LENGTH),
      eventSourceUrl: clean(req.body?.eventSourceUrl, 500),
      user: {
        email: clean(req.body?.user?.email, 160),
        phone: clean(req.body?.user?.phone, 30),
        firstName: clean(req.body?.user?.firstName, 80),
        lastName: clean(req.body?.user?.lastName, 80),
        externalId: clean(req.body?.user?.externalId, 80),
        fbp: clean(req.body?.fbp, 120),
        fbc: clean(req.body?.fbc, 300),
      },
      customData: sanitizeCustomData(req.body?.customData),
      req,
      config,
    });

    if (result?.skipped) {
      return res.json({
        status: "success",
        message: "Event skipped.",
        data: result,
      });
    }

    if (!result?.ok) {
      return res.status(502).json({
        status: "error",
        message: result?.message || "Meta Conversions API rejected the event.",
      });
    }

    return res.json({
      status: "success",
      message: "Event forwarded to Meta Conversions API.",
      data: {
        eventName: result.eventName,
        eventId: result.eventId,
        eventsReceived: result.eventsReceived,
      },
    });
  } catch (error) {
    next(error);
  }
};
