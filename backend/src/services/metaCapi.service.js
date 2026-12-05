import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { StoreSettingsModel } from "../models/storeSettings.model.js";

const DEFAULT_CARES_PIXEL_ID = "1515307003804621";
const GRAPH_API_VERSION = "v19.0";

// Standard Meta event names this integration is allowed to forward to the Conversions API
export const SUPPORTED_META_EVENTS = [
  "PageView",
  "ViewContent",
  "Contact",
  "Schedule",
  "Lead",
  "Purchase",
];

// Maps each supported Meta event to its settings toggle key
export const META_EVENT_TOGGLE_KEYS = {
  PageView: "pageView",
  ViewContent: "viewContent",
  Contact: "contact",
  Schedule: "schedule",
  Lead: "lead",
  Purchase: "purchase",
};

const DEFAULT_EVENT_TOGGLES = {
  pageView: true,
  viewContent: true,
  contact: true,
  schedule: true,
  lead: true,
  purchase: true,
};

// Computes SHA-256 hex digest for normalized Meta CAPI customer fields
export const sha256 = (value) => {
  if (!value || typeof value !== "string") return "";
  const clean = value.trim().toLowerCase();
  if (!clean) return "";
  return crypto.createHash("sha256").update(clean).digest("hex");
};

// Normalizes Bangladeshi phone numbers into 8801XXXXXXXXX digits for CAPI matching
export const normalizeBdPhone = (value) => {
  const digits = String(value || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return digits;
};

// Reads a named cookie value out of a raw request cookie header
const readCookie = (cookieHeader, name) => {
  const raw = String(cookieHeader || "");
  if (!raw) return "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : "";
};

// Extracts visitor IP address from proxy aware request headers
const resolveClientIp = (req) =>
  req?.headers?.["x-real-ip"] ||
  String(req?.headers?.["x-forwarded-for"] || "").split(",")[0].trim() ||
  req?.ip ||
  "";

// Resolves active Meta Pixel and CAPI settings from database with environment fallback
export const getMetaPixelConfig = async () => {
  const buildFallback = () => ({
    pixelId: env.FB_PIXEL_ID || DEFAULT_CARES_PIXEL_ID,
    accessToken: env.FB_ACCESS_TOKEN || "",
    testEventCode: env.FB_TEST_EVENT_CODE || "",
    isEnabled: true,
    enableBrowserPixel: true,
    enableCapi: true,
    advancedMatching: true,
    events: { ...DEFAULT_EVENT_TOGGLES },
    purchaseValue: 0,
    currency: "BDT",
    lastVerifiedAt: null,
    lastTestStatus: "untested",
    lastTestMessage: "",
  });

  try {
    let doc = null;
    if (mongoose.connection?.readyState === 1) {
      doc = await StoreSettingsModel.findOne({ key: "default" }).lean().catch(() => null);
    }
    const dbMeta = doc?.metaPixel || {};
    const dbEvents = dbMeta.events || {};

    return {
      pixelId: dbMeta.pixelId || env.FB_PIXEL_ID || DEFAULT_CARES_PIXEL_ID,
      accessToken: dbMeta.accessToken || env.FB_ACCESS_TOKEN || "",
      testEventCode: dbMeta.testEventCode || env.FB_TEST_EVENT_CODE || "",
      isEnabled: dbMeta.isEnabled ?? true,
      enableBrowserPixel: dbMeta.enableBrowserPixel ?? true,
      enableCapi: dbMeta.enableCapi ?? true,
      advancedMatching: dbMeta.advancedMatching ?? true,
      events: {
        pageView: dbEvents.pageView ?? DEFAULT_EVENT_TOGGLES.pageView,
        viewContent: dbEvents.viewContent ?? DEFAULT_EVENT_TOGGLES.viewContent,
        contact: dbEvents.contact ?? DEFAULT_EVENT_TOGGLES.contact,
        schedule: dbEvents.schedule ?? DEFAULT_EVENT_TOGGLES.schedule,
        lead: dbEvents.lead ?? DEFAULT_EVENT_TOGGLES.lead,
        purchase: dbEvents.purchase ?? DEFAULT_EVENT_TOGGLES.purchase,
      },
      purchaseValue: Number(dbMeta.purchaseValue || 0),
      currency: dbMeta.currency || "BDT",
      lastVerifiedAt: dbMeta.lastVerifiedAt || null,
      lastTestStatus: dbMeta.lastTestStatus || "untested",
      lastTestMessage: dbMeta.lastTestMessage || "",
    };
  } catch (error) {
    return buildFallback();
  }
};

// Reports whether a given standard event is currently enabled for Conversions API delivery
export const isMetaEventEnabled = (config, eventName) => {
  if (!config?.isEnabled || !config?.enableCapi) return false;
  if (!config.pixelId || !config.accessToken) return false;
  const toggleKey = META_EVENT_TOGGLE_KEYS[eventName];
  if (!toggleKey) return false;
  return config.events?.[toggleKey] !== false;
};

// Builds the hashed and non-hashed user_data block Meta uses for event match quality
export const buildMetaUserData = ({
  email = "",
  phone = "",
  firstName = "",
  lastName = "",
  externalId = "",
  fbp = "",
  fbc = "",
  country = "bd",
  advancedMatching = true,
  req = null,
}) => {
  const userData = {};

  if (country) userData.country = [sha256(country)];

  if (advancedMatching) {
    const phoneHash = sha256(normalizeBdPhone(phone));
    const emailHash = sha256(email);
    const fnHash = sha256(firstName);
    const lnHash = sha256(lastName);
    if (phoneHash) userData.ph = [phoneHash];
    if (emailHash) userData.em = [emailHash];
    if (fnHash) userData.fn = [fnHash];
    if (lnHash) userData.ln = [lnHash];
    if (externalId) userData.external_id = [sha256(String(externalId))];
  }

  const cookieHeader = req?.headers?.cookie || "";
  const resolvedFbp = fbp || readCookie(cookieHeader, "_fbp");
  const resolvedFbc = fbc || readCookie(cookieHeader, "_fbc");
  if (resolvedFbp) userData.fbp = resolvedFbp;
  if (resolvedFbc) userData.fbc = resolvedFbc;

  const ip = resolveClientIp(req);
  const ua = req?.headers?.["user-agent"] || "";
  if (ip) userData.client_ip_address = ip;
  if (ua) userData.client_user_agent = ua;

  return userData;
};

// Posts one or more prepared events to the Meta Conversions API endpoint
const postToGraph = async ({ pixelId, accessToken, testEventCode, events }) => {
  const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(
    pixelId
  )}/events?access_token=${encodeURIComponent(accessToken)}`;

  const payload = {
    data: events,
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message: body?.error?.message || `Meta Graph API responded with HTTP ${res.status}`,
        raw: body,
      };
    }
    return {
      ok: true,
      status: 200,
      eventsReceived: body?.events_received ?? events.length,
      fbtraceId: body?.fbtrace_id || "",
    };
  } catch (error) {
    return { ok: false, status: 500, message: error.message || "Network error contacting Meta Graph API." };
  }
};

// Dispatches a live verification event to Meta Conversions API Graph endpoint
export const testMetaCapiConnection = async ({ pixelId, accessToken, testEventCode = "" }) => {
  if (!pixelId || !accessToken) {
    return {
      success: false,
      status: 400,
      message: "Pixel ID and Conversions API Access Token are required.",
    };
  }

  const result = await postToGraph({
    pixelId,
    accessToken,
    testEventCode,
    events: [
      {
        event_name: "TestConnection",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `cares_test_${Date.now()}`,
        action_source: "website",
        user_data: {
          client_user_agent: "Cares-Bangladesh/Backend-CAPI-Tester",
          external_id: [sha256(`cares-capi-test-${pixelId}`)],
        },
        custom_data: {
          test: true,
          system: "Cares Bangladesh Admin",
        },
      },
    ],
  });

  if (!result.ok) {
    return {
      success: false,
      status: result.status,
      message: result.message,
      raw: result.raw,
    };
  }

  return {
    success: true,
    status: 200,
    message: "Meta Conversions API connection verified successfully.",
    eventsReceived: result.eventsReceived || 1,
    fbtraceId: result.fbtraceId || "",
  };
};

// Sends any supported standard event server-side, sharing event_id with the browser pixel for deduplication
export const sendMetaCapiEvent = async ({
  eventName,
  eventId = "",
  eventSourceUrl = "",
  eventTime = null,
  actionSource = "website",
  user = {},
  customData = {},
  req = null,
  config = null,
}) => {
  if (!SUPPORTED_META_EVENTS.includes(eventName)) {
    return { skipped: true, reason: "unsupported_event" };
  }

  const resolvedConfig = config || (await getMetaPixelConfig());
  if (!isMetaEventEnabled(resolvedConfig, eventName)) {
    return { skipped: true, reason: "event_disabled" };
  }

  const userData = buildMetaUserData({
    ...user,
    advancedMatching: resolvedConfig.advancedMatching,
    req,
  });

  const event = {
    event_name: eventName,
    event_time: eventTime || Math.floor(Date.now() / 1000),
    event_id: eventId || `${eventName.toLowerCase()}_${crypto.randomUUID()}`,
    action_source: actionSource,
    user_data: userData,
  };

  const sourceUrl = eventSourceUrl || req?.headers?.referer || "";
  if (sourceUrl) event.event_source_url = sourceUrl;

  const cleanCustomData = Object.fromEntries(
    Object.entries(customData || {}).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
  if (Object.keys(cleanCustomData).length > 0) event.custom_data = cleanCustomData;

  const result = await postToGraph({
    pixelId: resolvedConfig.pixelId,
    accessToken: resolvedConfig.accessToken,
    testEventCode: resolvedConfig.testEventCode,
    events: [event],
  });

  return { ...result, eventName, eventId: event.event_id };
};

// Chooses the standard Meta event that best matches an inquiry submission source
export const resolveInquiryEventName = (inquiry) => {
  const source = String(inquiry?.source || "").toLowerCase();
  if (source.includes("contact")) return "Contact";
  if (source.includes("book-a-tour") || source.includes("assessment") || source.includes("appointment")) {
    return "Schedule";
  }
  return "Lead";
};

// Splits a full parent name into first and last name parts for advanced matching
const splitName = (fullName) => {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || "", lastName: parts.slice(1).join(" ") };
};

// Builds the shared user payload used by every inquiry driven CAPI event
const buildInquiryUser = (inquiry) => {
  const { firstName, lastName } = splitName(inquiry?.parentName);
  return {
    email: inquiry?.email || "",
    phone: inquiry?.phone || "",
    firstName,
    lastName,
    externalId: inquiry?._id?.toString() || "",
    fbp: inquiry?.fbp || "",
    fbc: inquiry?.fbc || "",
  };
};

// Sends a server-side Lead, Schedule or Contact event when a website inquiry is submitted
export const sendMetaCapiLeadEvent = async (inquiry, req = null) => {
  const eventName = resolveInquiryEventName(inquiry);
  const inquiryId = inquiry?._id?.toString() || Date.now();

  return sendMetaCapiEvent({
    eventName,
    eventId: inquiry?.metaEventId || `${eventName.toLowerCase()}_${inquiryId}`,
    eventSourceUrl: req?.headers?.referer || "https://caresbangladesh.com/free-screening",
    user: buildInquiryUser(inquiry),
    customData: {
      content_name: inquiry?.service || "Free Screening",
      content_category: inquiry?.source || "free-screening",
    },
    req,
  });
};

// Sends a server-side Purchase event once a lead is marked as paid in the dashboard
export const sendMetaCapiPurchaseEvent = async (inquiry, req = null) => {
  const config = await getMetaPixelConfig();
  const inquiryId = inquiry?._id?.toString() || Date.now();
  const value = Number(inquiry?.paidAmount || 0) || config.purchaseValue || 0;

  return sendMetaCapiEvent({
    eventName: "Purchase",
    eventId: `purchase_${inquiryId}`,
    eventSourceUrl: req?.headers?.referer || "https://caresbangladesh.com",
    actionSource: "system_generated",
    user: buildInquiryUser(inquiry),
    customData: {
      value,
      currency: inquiry?.paidCurrency || config.currency || "BDT",
      content_name: inquiry?.service || "Therapy Program",
      content_category: inquiry?.source || "paid-lead",
    },
    req,
    config,
  });
};
