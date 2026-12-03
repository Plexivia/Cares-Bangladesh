import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { StoreSettingsModel } from "../models/storeSettings.model.js";

const DEFAULT_CARES_PIXEL_ID = "4549564621950252";

// Computes SHA-256 hex digest for normalized Meta CAPI customer fields
const sha256 = (value) => {
  if (!value || typeof value !== "string") return "";
  const clean = value.trim().toLowerCase();
  if (!clean) return "";
  return crypto.createHash("sha256").update(clean).digest("hex");
};

// Normalizes Bangladeshi phone numbers into 8801XXXXXXXXX digits for CAPI matching
const normalizeBdPhone = (value) => {
  const digits = String(value || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return digits;
};

// Resolves active Meta Pixel and CAPI settings from database with environment fallback
export const getMetaPixelConfig = async () => {
  try {
    let doc = null;
    if (mongoose.connection?.readyState === 1) {
      doc = await StoreSettingsModel.findOne({ key: "default" }).lean().catch(() => null);
    }
    const dbMeta = doc?.metaPixel || {};
    const pixelId = dbMeta.pixelId || env.FB_PIXEL_ID || DEFAULT_CARES_PIXEL_ID;
    const accessToken = dbMeta.accessToken || env.FB_ACCESS_TOKEN || "";
    const testEventCode = dbMeta.testEventCode || env.FB_TEST_EVENT_CODE || "";

    return {
      pixelId,
      accessToken,
      testEventCode,
      isEnabled: dbMeta.isEnabled ?? true,
      enableBrowserPixel: dbMeta.enableBrowserPixel ?? true,
      enableCapi: dbMeta.enableCapi ?? true,
      advancedMatching: dbMeta.advancedMatching ?? true,
      lastVerifiedAt: dbMeta.lastVerifiedAt || null,
      lastTestStatus: dbMeta.lastTestStatus || "untested",
      lastTestMessage: dbMeta.lastTestMessage || "",
    };
  } catch (error) {
    return {
      pixelId: env.FB_PIXEL_ID || DEFAULT_CARES_PIXEL_ID,
      accessToken: env.FB_ACCESS_TOKEN || "",
      testEventCode: env.FB_TEST_EVENT_CODE || "",
      isEnabled: true,
      enableBrowserPixel: true,
      enableCapi: true,
      advancedMatching: true,
      lastVerifiedAt: null,
      lastTestStatus: "untested",
      lastTestMessage: "",
    };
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

  const endpoint = `https://graph.facebook.com/v19.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
  const payload = {
    data: [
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
        success: false,
        status: res.status,
        message: body?.error?.message || `Meta Graph API responded with HTTP ${res.status}`,
        raw: body,
      };
    }

    return {
      success: true,
      status: 200,
      message: "Meta Conversions API connection verified successfully.",
      eventsReceived: body?.events_received || 1,
      fbtraceId: body?.fbtrace_id || "",
    };
  } catch (error) {
    return {
      success: false,
      status: 500,
      message: error.message || "Network error contacting Meta Graph API.",
    };
  }
};

// Sends a server-side Lead event to Meta Conversions API when CAPI is enabled
export const sendMetaCapiLeadEvent = async (inquiry, req = null) => {
  const config = await getMetaPixelConfig();
  if (!config.isEnabled || !config.enableCapi || !config.pixelId || !config.accessToken) {
    return { skipped: true };
  }

  const phoneHash = sha256(normalizeBdPhone(inquiry.phone));
  const emailHash = sha256(inquiry.email);
  const nameParts = String(inquiry.parentName || "").trim().split(/\s+/);
  const fnHash = sha256(nameParts[0] || "");
  const lnHash = sha256(nameParts.slice(1).join(" "));

  const userData = {
    country: [sha256("bd")],
  };

  if (config.advancedMatching) {
    if (phoneHash) userData.ph = [phoneHash];
    if (emailHash) userData.em = [emailHash];
    if (fnHash) userData.fn = [fnHash];
    if (lnHash) userData.ln = [lnHash];
  }

  const ip =
    req?.headers?.["x-real-ip"] ||
    String(req?.headers?.["x-forwarded-for"] || "").split(",")[0].trim() ||
    req?.ip ||
    "";
  const ua = req?.headers?.["user-agent"] || "";
  if (ip) userData.client_ip_address = ip;
  if (ua) userData.client_user_agent = ua;

  const endpoint = `https://graph.facebook.com/v19.0/${encodeURIComponent(config.pixelId)}/events?access_token=${encodeURIComponent(config.accessToken)}`;
  const payload = {
    data: [
      {
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `lead_${inquiry._id?.toString() || Date.now()}`,
        action_source: "website",
        event_source_url: req?.headers?.referer || "https://caresbangladesh.com/free-screening",
        user_data: userData,
        custom_data: {
          content_name: inquiry.service || "Free Screening",
          content_category: inquiry.source || "free-screening",
        },
      },
    ],
    ...(config.testEventCode ? { test_event_code: config.testEventCode } : {}),
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, status: res.status };
  } catch (error) {
    return { ok: false, error: error.message };
  }
};
