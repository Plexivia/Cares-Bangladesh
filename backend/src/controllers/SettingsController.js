import { StoreSettingsModel } from "../models/storeSettings.model.js";
import { BlogModel } from "../models/blog.model.js";
import { getMetaPixelConfig, testMetaCapiConnection } from "../services/metaCapi.service.js";
const getTikTokPixelConfig = async () => ({});
const testTikTokEventsApiConnection = async () => ({ success: false });
import { config as clientConfig } from "../config/index.js";

// Retrieves full Meta Pixel and Conversions API settings for Dashboard administration
export const getMetaPixelSettings = async (req, res, next) => {
  try {
    const config = await getMetaPixelConfig();
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();

    return res.json({
      status: "success",
      data: {
        ...config,
        isPersistedInDb: Boolean(doc?.metaPixel?.pixelId),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists updated Meta Pixel and Conversions API settings to database
export const updateMetaPixelSettings = async (req, res, next) => {
  try {
    const {
      pixelId = "",
      accessToken = "",
      testEventCode = "",
      isEnabled = true,
      enableBrowserPixel = true,
      enableCapi = true,
      advancedMatching = true,
      events = {},
      purchaseValue = 0,
      currency = "BDT",
    } = req.body || {};

    const cleanPixelId = String(pixelId).trim();
    const cleanAccessToken = String(accessToken).trim();
    const cleanTestEventCode = String(testEventCode).trim();
    const parsedPurchaseValue = Number(purchaseValue);

    const updatePayload = {
      "metaPixel.pixelId": cleanPixelId,
      "metaPixel.accessToken": cleanAccessToken,
      "metaPixel.testEventCode": cleanTestEventCode,
      "metaPixel.isEnabled": Boolean(isEnabled),
      "metaPixel.enableBrowserPixel": Boolean(enableBrowserPixel),
      "metaPixel.enableCapi": Boolean(enableCapi),
      "metaPixel.advancedMatching": Boolean(advancedMatching),
      "metaPixel.events.pageView": events.pageView !== false,
      "metaPixel.events.viewContent": events.viewContent !== false,
      "metaPixel.events.contact": events.contact !== false,
      "metaPixel.events.schedule": events.schedule !== false,
      "metaPixel.events.lead": events.lead !== false,
      "metaPixel.events.purchase": events.purchase !== false,
      "metaPixel.purchaseValue":
        Number.isFinite(parsedPurchaseValue) && parsedPurchaseValue > 0 ? parsedPurchaseValue : 0,
      "metaPixel.currency": String(currency || "BDT").trim().toUpperCase() || "BDT",
      updatedBy: req.user?.userId || null,
    };

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "Meta Pixel settings saved successfully.",
      data: updatedDoc.metaPixel,
    });
  } catch (error) {
    next(error);
  }
};

// Executes a live test event against Meta Graph API and updates verification status
export const testMetaPixelConnection = async (req, res, next) => {
  try {
    const currentConfig = await getMetaPixelConfig();
    const targetPixelId = (req.body?.pixelId || currentConfig.pixelId || "").trim();
    const targetAccessToken = (req.body?.accessToken || currentConfig.accessToken || "").trim();
    const targetTestEventCode = (req.body?.testEventCode ?? currentConfig.testEventCode ?? "").trim();

    if (!targetPixelId || !targetAccessToken) {
      return res.status(400).json({
        status: "error",
        message: "Both Pixel ID and Conversions API Access Token must be provided to test the connection.",
      });
    }

    const testResult = await testMetaCapiConnection({
      pixelId: targetPixelId,
      accessToken: targetAccessToken,
      testEventCode: targetTestEventCode,
    });

    const isSuccess = testResult.success === true;
    const now = new Date();
    const statusVal = isSuccess ? "connected" : "failed";
    const statusMsg = testResult.message || (isSuccess ? "Connected" : "Test failed");

    await StoreSettingsModel.updateOne(
      { key: "default" },
      {
        $set: {
          "metaPixel.lastVerifiedAt": isSuccess ? now : currentConfig.lastVerifiedAt,
          "metaPixel.lastTestStatus": statusVal,
          "metaPixel.lastTestMessage": statusMsg,
        },
      },
      { upsert: true }
    );

    if (!isSuccess) {
      return res.status(testResult.status >= 400 && testResult.status < 600 ? testResult.status : 400).json({
        status: "error",
        message: testResult.message,
        details: testResult.raw || null,
      });
    }

    return res.json({
      status: "success",
      message: testResult.message,
      data: {
        eventsReceived: testResult.eventsReceived,
        fbtraceId: testResult.fbtraceId,
        verifiedAt: now,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Returns public sanitized Meta Pixel configuration for customer storefront integration
export const getPublicMetaPixelConfig = async (req, res, next) => {
  try {
    const config = await getMetaPixelConfig();

    return res.json({
      status: "success",
      data: {
        pixelId: config.isEnabled ? config.pixelId : "",
        isEnabled: config.isEnabled,
        enableBrowserPixel: config.enableBrowserPixel,
        enableCapi: config.enableCapi,
        advancedMatching: config.advancedMatching,
        events: config.events,
        currency: config.currency,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves full TikTok Pixel and Events API settings for Dashboard administration
export const getTikTokPixelSettings = async (req, res, next) => {
  try {
    const config = await getTikTokPixelConfig();
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();

    return res.json({
      status: "success",
      data: {
        ...config,
        isPersistedInDb: Boolean(doc?.tiktokPixel?.pixelId),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists updated TikTok Pixel and Events API settings to database
export const updateTikTokPixelSettings = async (req, res, next) => {
  try {
    const {
      pixelId = "",
      accessToken = "",
      testEventCode = "",
      isEnabled = true,
      enableBrowserPixel = true,
      enableEventsApi = true,
      advancedMatching = true,
    } = req.body || {};

    const cleanPixelId = String(pixelId).trim();
    const cleanAccessToken = String(accessToken).trim();
    const cleanTestEventCode = String(testEventCode).trim();

    const updatePayload = {
      "tiktokPixel.pixelId": cleanPixelId,
      "tiktokPixel.accessToken": cleanAccessToken,
      "tiktokPixel.testEventCode": cleanTestEventCode,
      "tiktokPixel.isEnabled": Boolean(isEnabled),
      "tiktokPixel.enableBrowserPixel": Boolean(enableBrowserPixel),
      "tiktokPixel.enableEventsApi": Boolean(enableEventsApi),
      "tiktokPixel.advancedMatching": Boolean(advancedMatching),
      updatedBy: req.user?.userId || null,
    };

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "TikTok Pixel settings saved successfully.",
      data: updatedDoc.tiktokPixel,
    });
  } catch (error) {
    next(error);
  }
};

// Executes a live test event against TikTok Events API and updates verification status
export const testTikTokPixelConnection = async (req, res, next) => {
  try {
    const currentConfig = await getTikTokPixelConfig();
    const targetPixelId = (req.body?.pixelId || currentConfig.pixelId || "").trim();
    const targetAccessToken = (req.body?.accessToken || currentConfig.accessToken || "").trim();
    const targetTestEventCode = (req.body?.testEventCode ?? currentConfig.testEventCode ?? "").trim();

    if (!targetPixelId || !targetAccessToken) {
      return res.status(400).json({
        status: "error",
        message: "Both Pixel ID and Events API Access Token must be provided to test the connection.",
      });
    }

    const testResult = await testTikTokEventsApiConnection({
      pixelId: targetPixelId,
      accessToken: targetAccessToken,
      testEventCode: targetTestEventCode,
    });

    const isSuccess = testResult.success === true;
    const now = new Date();
    const statusVal = isSuccess ? "connected" : "failed";
    const statusMsg = testResult.message || (isSuccess ? "Connected" : "Test failed");

    await StoreSettingsModel.updateOne(
      { key: "default" },
      {
        $set: {
          "tiktokPixel.lastVerifiedAt": isSuccess ? now : currentConfig.lastVerifiedAt,
          "tiktokPixel.lastTestStatus": statusVal,
          "tiktokPixel.lastTestMessage": statusMsg,
        },
      },
      { upsert: true }
    );

    if (!isSuccess) {
      return res.status(testResult.status >= 400 && testResult.status < 600 ? testResult.status : 400).json({
        status: "error",
        message: testResult.message,
        details: testResult.raw || null,
      });
    }

    return res.json({
      status: "success",
      message: testResult.message,
      data: {
        requestId: testResult.requestId,
        verifiedAt: now,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Returns public sanitized TikTok Pixel configuration for customer storefront integration
export const getPublicTikTokPixelConfig = async (req, res, next) => {
  try {
    const config = await getTikTokPixelConfig();

    return res.json({
      status: "success",
      data: {
        pixelId: config.isEnabled ? config.pixelId : "",
        isEnabled: config.isEnabled,
        enableBrowserPixel: config.enableBrowserPixel,
        advancedMatching: config.advancedMatching,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves Google Analytics settings from database with fallback to tenant client configuration
export const getGoogleAnalyticsSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const dbGa = doc?.googleAnalytics || {};
    const fallbackGa = clientConfig?.googleAnalytics || {};

    const data = {
      measurementId: dbGa.measurementId || fallbackGa.measurementId || "",
      gtmId: dbGa.gtmId || fallbackGa.gtmId || "",
      propertyId: dbGa.propertyId || fallbackGa.propertyId || "",
      streamName: dbGa.streamName || fallbackGa.streamName || "",
      isEnabled: dbGa.isEnabled ?? true,
      enhancedMeasurement: dbGa.enhancedMeasurement ?? fallbackGa.enhancedMeasurement ?? true,
      lastVerifiedAt: dbGa.lastVerifiedAt || null,
      isPersistedInDb: Boolean(doc?.googleAnalytics?.measurementId),
    };

    return res.json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Persists updated Google Analytics settings to database
export const updateGoogleAnalyticsSettings = async (req, res, next) => {
  try {
    const {
      measurementId = "",
      gtmId = "",
      propertyId = "",
      streamName = "",
      isEnabled = true,
      enhancedMeasurement = true,
    } = req.body || {};

    const cleanMeasurementId = String(measurementId).trim();
    const cleanGtmId = String(gtmId).trim();
    const cleanPropertyId = String(propertyId).trim();
    const cleanStreamName = String(streamName).trim();

    const updatePayload = {
      "googleAnalytics.measurementId": cleanMeasurementId,
      "googleAnalytics.gtmId": cleanGtmId,
      "googleAnalytics.propertyId": cleanPropertyId,
      "googleAnalytics.streamName": cleanStreamName,
      "googleAnalytics.isEnabled": Boolean(isEnabled),
      "googleAnalytics.enhancedMeasurement": Boolean(enhancedMeasurement),
      "googleAnalytics.lastVerifiedAt": cleanMeasurementId ? new Date() : null,
      updatedBy: req.user?.userId || null,
    };

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "Google Analytics settings saved successfully.",
      data: updatedDoc.googleAnalytics,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves SEO settings from database with fallback to tenant client configuration
export const getSeoSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const dbSeo = doc?.seo || {};

    const data = {
      metaTitle: dbSeo.metaTitle || clientConfig?.brandName || "Cares Bangladesh | Occupational & Speech Therapy Center in Dhaka",
      metaDescription: dbSeo.metaDescription || "Best Occupational, Speech & Language Therapy, ABA & Early Childhood Learning center in Dhaka Bangladesh.",
      keywords: Array.isArray(dbSeo.keywords) && dbSeo.keywords.length ? dbSeo.keywords : ["Occupational Therapy", "Speech Therapy", "ABA Therapy", "Child Development", "Dhaka"],
      ogImage: dbSeo.ogImage || clientConfig?.logoUrl || "/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png",
      siteName: dbSeo.siteName || clientConfig?.brandName || "Cares Bangladesh",
      twitterHandle: dbSeo.twitterHandle || "@caresbangladesh",
      canonicalBaseUrl: dbSeo.canonicalBaseUrl || (clientConfig?.domain ? `https://${clientConfig.domain}` : "https://caresbangladesh.com"),
      robotsTxt: dbSeo.robotsTxt || "User-agent: *\nAllow: /\nDisallow: /dashboard/\nDisallow: /api/",
      gscVerificationCode: dbSeo.gscVerificationCode || "",
      isPersistedInDb: Boolean(doc?.seo?.metaTitle),
    };

    return res.json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves SEO metadata for a specific route slug with fallback to global SEO
export const getSlugSeoSettings = async (req, res, next) => {
  try {
    const slug = (req.params.slug || "").trim();
    const blog = await BlogModel.findOne({ slug, isActive: true }).lean();
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const globalSeo = doc?.seo || {};

    if (blog && (blog.seo?.title || blog.title)) {
      return res.json({
        status: "success",
        data: {
          title: blog.seo?.title || blog.title,
          description: blog.seo?.description || blog.excerpt || globalSeo.metaDescription || "",
          canonical: blog.seo?.canonical || `${globalSeo.canonicalBaseUrl || "https://caresbangladesh.com"}/${slug}`,
          focusKeyword: blog.seo?.focusKeyword || "",
          ogTitle: blog.seo?.ogTitle || blog.seo?.title || blog.title,
          ogDescription: blog.seo?.ogDescription || blog.seo?.description || blog.excerpt || "",
          ogImage: blog.seo?.ogImage || blog.coverImage || globalSeo.ogImage || "",
          twitterTitle: blog.seo?.twitterTitle || blog.seo?.title || blog.title,
          twitterDescription: blog.seo?.twitterDescription || blog.seo?.description || "",
          twitterImage: blog.seo?.twitterImage || blog.coverImage || globalSeo.ogImage || "",
          isRobotsNoindex: Boolean(blog.seo?.isRobotsNoindex),
        },
      });
    }

    const title = slug
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    return res.json({
      status: "success",
      data: {
        title: `${title} | ${globalSeo.siteName || "Cares Bangladesh"}`,
        description: globalSeo.metaDescription || "Best Occupational, Speech & Language Therapy, ABA & Early Childhood Learning center in Dhaka Bangladesh.",
        canonical: `${globalSeo.canonicalBaseUrl || "https://caresbangladesh.com"}/${slug}`,
        focusKeyword: "",
        ogTitle: `${title} | ${globalSeo.siteName || "Cares Bangladesh"}`,
        ogDescription: globalSeo.metaDescription || "",
        ogImage: globalSeo.ogImage || "/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png",
        twitterTitle: `${title} | ${globalSeo.siteName || "Cares Bangladesh"}`,
        twitterDescription: globalSeo.metaDescription || "",
        twitterImage: globalSeo.ogImage || "/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png",
        isRobotsNoindex: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists updated SEO settings to database
export const updateSeoSettings = async (req, res, next) => {
  try {
    const {
      metaTitle = "",
      metaDescription = "",
      keywords = [],
      ogImage = "",
      siteName = "",
      twitterHandle = "",
      canonicalBaseUrl = "",
      robotsTxt = "",
      gscVerificationCode = "",
    } = req.body || {};

    const cleanKeywords = Array.isArray(keywords)
      ? keywords.map((k) => String(k).trim()).filter(Boolean)
      : typeof keywords === "string"
      ? keywords.split(",").map((k) => k.trim()).filter(Boolean)
      : [];

    const updatePayload = {
      "seo.metaTitle": String(metaTitle).trim(),
      "seo.metaDescription": String(metaDescription).trim(),
      "seo.keywords": cleanKeywords,
      "seo.ogImage": String(ogImage).trim(),
      "seo.siteName": String(siteName).trim(),
      "seo.twitterHandle": String(twitterHandle).trim(),
      "seo.canonicalBaseUrl": String(canonicalBaseUrl).trim(),
      "seo.robotsTxt": String(robotsTxt).trim(),
      "seo.gscVerificationCode": String(gscVerificationCode).trim(),
      updatedBy: req.user?.userId || null,
    };

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "SEO settings saved successfully.",
      data: updatedDoc.seo,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves branding settings
export const getBrandingSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const branding = doc?.branding || {};
    
    return res.json({
      status: "success",
      data: {
        logoUrl: branding.logoUrl || "/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png",
        faviconUrl: branding.faviconUrl || "/uploads/2024/08/site_icon-removebg-preview.png",
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists updated branding settings
export const updateBrandingSettings = async (req, res, next) => {
  try {
    const { logoUrl = "", faviconUrl = "" } = req.body || {};

    const updatePayload = {
      "branding.logoUrl": String(logoUrl).trim(),
      "branding.faviconUrl": String(faviconUrl).trim(),
      updatedBy: req.user?.userId || null,
    };

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "Branding settings saved successfully.",
      data: updatedDoc.branding,
    });
  } catch (error) {
    next(error);
  }
};

const DEFAULT_BUSINESS = {
  name: "Cares Bangladesh",
  tagline: "Accept. Understand. Love",
  phone: "01765-498585",
  whatsapp: "8801765498585",
  email: "carebangladeshinfo@gmail.com",
  address: "North lane from Sabujbag police station, Sub-Post office goli, Jhinuk, 117, Middle Basabo, Sabujbag., Dhaka, Bangladesh, 1214",
  workingHours: "Sat - Thu: 9:00 AM - 7:00 PM",
  websiteUrl: "https://caresbangladesh.com",
  facebookUrl: "https://www.facebook.com/caresbangladesh.org",
  youtubeUrl: "https://www.youtube.com/@caresbangladesh",
  instagramUrl: "https://www.instagram.com/caresbangladesh",
  linkedinUrl: "https://www.linkedin.com/company/caresbangladesh",
  forwardEmails: [],
};

const DEFAULT_TEMPLATE = {
  preset: "modern",
  branding: {
    primaryColor: "#0E6E6A",
    secondaryColor: "#F2704E",
    darkColor: "#0f172a",
    lightBgColor: "#f8fafc",
    fontFamily: "Inter, sans-serif",
    borderRadius: "8px",
  },
  header: {
    logoHeight: 64,
    logoPlacement: "left",
    showHeaderAccent: true,
    documentTitle: "INVOICE & RECEIPT",
    documentSubtitle: "Therapy & Assessment Services",
    showWatermark: false,
    watermarkText: "PAID",
  },
  table: {
    showCode: true,
    showUnitPrice: true,
    zebraStripes: true,
    currencySymbol: "৳",
  },
  footer: {
    showNotes: true,
    showTerms: true,
    showSignatures: true,
    showQrCode: true,
    notesText: "Thank you for trusting Cares Bangladesh with your child's development.",
    termsText: "Please bring this receipt during your scheduled therapy or assessment session.",
  },
  email: {
    bannerBg: "#0E6E6A",
    buttonColor: "#F2704E",
    buttonText: "Visit Cares Bangladesh",
    footerText: "Cares Bangladesh · Child Therapy & Development Center, Basabo, Dhaka",
  },
};

// Retrieves general business profile and contact settings
export const getBusinessSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const dbBusiness = doc?.business || {};
    const dbBranding = doc?.branding || {};

    return res.json({
      status: "success",
      data: {
        ...DEFAULT_BUSINESS,
        ...dbBusiness,
        forwardEmails: Array.isArray(dbBusiness.forwardEmails) ? dbBusiness.forwardEmails : [],
        logoUrl: dbBranding.logoUrl || "/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png",
        faviconUrl: dbBranding.faviconUrl || "/uploads/2024/08/site_icon-removebg-preview.png",
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists general business settings and optional branding URLs
export const updateBusinessSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const allowedFields = [
      "name",
      "tagline",
      "phone",
      "whatsapp",
      "email",
      "address",
      "workingHours",
      "websiteUrl",
      "facebookUrl",
      "youtubeUrl",
      "instagramUrl",
      "linkedinUrl",
    ];

    const updatePayload = {
      updatedBy: req.user?.userId || null,
    };

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updatePayload[`business.${field}`] = String(body[field]).trim();
      }
    });

    if (body.forwardEmails !== undefined) {
      const list = Array.isArray(body.forwardEmails)
        ? body.forwardEmails
        : String(body.forwardEmails || "").split(",");
      updatePayload["business.forwardEmails"] = list.map((e) => String(e).trim()).filter(Boolean);
    }

    if (body.logoUrl !== undefined) {
      updatePayload["branding.logoUrl"] = String(body.logoUrl).trim();
    }
    if (body.faviconUrl !== undefined) {
      updatePayload["branding.faviconUrl"] = String(body.faviconUrl).trim();
    }

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "General business settings saved successfully.",
      data: {
        ...DEFAULT_BUSINESS,
        ...(updatedDoc.business || {}),
        logoUrl: updatedDoc.branding?.logoUrl || "",
        faviconUrl: updatedDoc.branding?.faviconUrl || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves CMS content slot mappings merged with branding defaults
export const getCmsAssetsSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const slots = { ...(doc?.cmsAssets || {}) };

    if (!slots.logo && doc?.branding?.logoUrl) {
      slots.logo = { url: doc.branding.logoUrl, filename: "logo", updatedAt: doc.updatedAt };
    }
    if (!slots.favicon && doc?.branding?.faviconUrl) {
      slots.favicon = { url: doc.branding.faviconUrl, filename: "favicon", updatedAt: doc.updatedAt };
    }
    if (!slots["og-banner"] && doc?.seo?.ogImage) {
      slots["og-banner"] = { url: doc.seo.ogImage, filename: "og-banner", updatedAt: doc.updatedAt };
    }

    return res.json({
      status: "success",
      data: slots,
    });
  } catch (error) {
    next(error);
  }
};

// Saves an uploaded asset URL to a named CMS slot and syncs branding or OG image
export const updateCmsAssetSlot = async (req, res, next) => {
  try {
    const { slotKey = "", url = "", filename = "" } = req.body || {};
    const cleanKey = String(slotKey).trim();
    const cleanUrl = String(url).trim();

    if (!cleanKey || !cleanUrl) {
      return res.status(400).json({
        status: "error",
        message: "slotKey and url are required.",
      });
    }

    const updatePayload = {
      [`cmsAssets.${cleanKey}`]: {
        url: cleanUrl,
        filename: String(filename || cleanKey).trim(),
        updatedAt: new Date().toISOString(),
      },
      updatedBy: req.user?.userId || null,
    };

    if (cleanKey === "logo") updatePayload["branding.logoUrl"] = cleanUrl;
    if (cleanKey === "favicon") updatePayload["branding.faviconUrl"] = cleanUrl;
    if (cleanKey === "og-banner") updatePayload["seo.ogImage"] = cleanUrl;

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      status: "success",
      message: "CMS asset updated successfully.",
      data: updatedDoc.cmsAssets || {},
    });
  } catch (error) {
    next(error);
  }
};

// Removes a saved asset mapping from a named CMS slot
export const deleteCmsAssetSlot = async (req, res, next) => {
  try {
    const cleanKey = String(req.params.slotKey || "").trim();
    if (!cleanKey) {
      return res.status(400).json({ status: "error", message: "slotKey is required." });
    }

    const unsetPayload = { [`cmsAssets.${cleanKey}`]: 1 };
    const setPayload = { updatedBy: req.user?.userId || null };
    if (cleanKey === "logo") setPayload["branding.logoUrl"] = "";
    if (cleanKey === "favicon") setPayload["branding.faviconUrl"] = "";

    const updatedDoc = await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $unset: unsetPayload, $set: setPayload },
      { new: true }
    ).lean();

    return res.json({
      status: "success",
      message: "CMS asset slot cleared.",
      data: updatedDoc?.cmsAssets || {},
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves invoice and email template customization settings
export const getTemplateSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const saved = doc?.templates || {};
    const merged = {
      ...DEFAULT_TEMPLATE,
      ...saved,
      branding: { ...DEFAULT_TEMPLATE.branding, ...(saved.branding || {}) },
      header: { ...DEFAULT_TEMPLATE.header, ...(saved.header || {}) },
      table: { ...DEFAULT_TEMPLATE.table, ...(saved.table || {}) },
      footer: { ...DEFAULT_TEMPLATE.footer, ...(saved.footer || {}) },
      email: { ...DEFAULT_TEMPLATE.email, ...(saved.email || {}) },
    };

    return res.json({
      status: "success",
      data: merged,
    });
  } catch (error) {
    next(error);
  }
};

// Persists invoice and email template customization settings
export const updateTemplateSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const merged = {
      ...DEFAULT_TEMPLATE,
      ...body,
      branding: { ...DEFAULT_TEMPLATE.branding, ...(body.branding || {}) },
      header: { ...DEFAULT_TEMPLATE.header, ...(body.header || {}) },
      table: { ...DEFAULT_TEMPLATE.table, ...(body.table || {}) },
      footer: { ...DEFAULT_TEMPLATE.footer, ...(body.footer || {}) },
      email: { ...DEFAULT_TEMPLATE.email, ...(body.email || {}) },
    };

    await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: { templates: merged, updatedBy: req.user?.userId || null } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({
      status: "success",
      message: "Invoice & template settings saved successfully.",
      data: merged,
    });
  } catch (error) {
    next(error);
  }
};

// Resets invoice and email template settings back to defaults
export const resetTemplateSettings = async (req, res, next) => {
  try {
    await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: { templates: DEFAULT_TEMPLATE, updatedBy: req.user?.userId || null } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({
      status: "success",
      message: "Template settings reset to defaults.",
      data: DEFAULT_TEMPLATE,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieves admin view appearance style settings
export const getAppearanceSettings = async (req, res, next) => {
  try {
    const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
    const appearance = doc?.appearance || {};

    return res.json({
      status: "success",
      data: {
        primaryColor: appearance.primaryColor || "",
        radius: appearance.radius || "",
        background: appearance.background || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

// Persists admin view appearance style settings
export const updateAppearanceSettings = async (req, res, next) => {
  try {
    const { primaryColor = "", radius = "", background = "" } = req.body || {};
    const payload = {
      primaryColor: String(primaryColor).trim(),
      radius: String(radius).trim(),
      background: String(background).trim(),
    };

    await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: { appearance: payload, updatedBy: req.user?.userId || null } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({
      status: "success",
      message: "Admin view styles saved successfully.",
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};
