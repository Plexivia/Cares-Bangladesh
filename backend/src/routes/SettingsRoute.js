import { Router } from "express";
import {
  getMetaPixelSettings,
  updateMetaPixelSettings,
  testMetaPixelConnection,
  getPublicMetaPixelConfig,
  getTikTokPixelSettings,
  updateTikTokPixelSettings,
  testTikTokPixelConnection,
  getPublicTikTokPixelConfig,
  getGoogleAnalyticsSettings,
  updateGoogleAnalyticsSettings,
  getSeoSettings,
  getSlugSeoSettings,
  updateSeoSettings,
  getBrandingSettings,
  updateBrandingSettings,
  getBusinessSettings,
  updateBusinessSettings,
  getCmsAssetsSettings,
  updateCmsAssetSlot,
  deleteCmsAssetSlot,
  getTemplateSettings,
  updateTemplateSettings,
  resetTemplateSettings,
  getAppearanceSettings,
  updateAppearanceSettings,
} from "../controllers/SettingsController.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const settingsRouter = Router();

// Public branding settings
settingsRouter.get("/public/branding", getBrandingSettings);

// Public business contact settings
settingsRouter.get("/public/business", getBusinessSettings);

// Public SEO settings
settingsRouter.get("/public/seo", getSeoSettings);
settingsRouter.get("/public/seo/:slug", getSlugSeoSettings);

// Public sanitized Meta Pixel configuration for customer storefront
settingsRouter.get("/public/meta-pixel", getPublicMetaPixelConfig);

// Public sanitized TikTok Pixel configuration for customer storefront
settingsRouter.get("/public/tiktok-pixel", getPublicTikTokPixelConfig);

// Protected Branding administration endpoints
settingsRouter.get(
  "/branding",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getBrandingSettings
);

settingsRouter.put(
  "/branding",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateBrandingSettings
);

// Protected Meta Pixel and CAPI administration endpoints
settingsRouter.get(
  "/meta-pixel",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getMetaPixelSettings
);

settingsRouter.put(
  "/meta-pixel",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateMetaPixelSettings
);

settingsRouter.post(
  "/meta-pixel/test",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  testMetaPixelConnection
);

// Protected TikTok Pixel and Events API administration endpoints
settingsRouter.get(
  "/tiktok-pixel",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getTikTokPixelSettings
);

settingsRouter.put(
  "/tiktok-pixel",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateTikTokPixelSettings
);

settingsRouter.post(
  "/tiktok-pixel/test",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  testTikTokPixelConnection
);

// Protected Google Analytics administration endpoints
settingsRouter.get(
  "/google-analytics",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getGoogleAnalyticsSettings
);

settingsRouter.put(
  "/google-analytics",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateGoogleAnalyticsSettings
);

// Protected SEO administration endpoints
settingsRouter.get(
  "/seo",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getSeoSettings
);

settingsRouter.put(
  "/seo",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateSeoSettings
);

settingsRouter.get(
  "/business",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getBusinessSettings
);

settingsRouter.put(
  "/business",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateBusinessSettings
);

settingsRouter.get(
  "/cms-assets",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getCmsAssetsSettings
);

settingsRouter.put(
  "/cms-assets",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateCmsAssetSlot
);

settingsRouter.delete(
  "/cms-assets/:slotKey",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  deleteCmsAssetSlot
);

settingsRouter.get(
  "/templates",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  getTemplateSettings
);

settingsRouter.put(
  "/templates",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateTemplateSettings
);

settingsRouter.post(
  "/templates/reset",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  resetTemplateSettings
);

settingsRouter.get(
  "/appearance",
  authenticateToken,
  getAppearanceSettings
);

settingsRouter.put(
  "/appearance",
  authenticateToken,
  authorizeRoles("Owner", "Admin"),
  updateAppearanceSettings
);

export default settingsRouter;
