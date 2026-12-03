import mongoose, { Schema, model } from "mongoose";

const storeSettingsSchema = new Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
      index: true,
      trim: true,
    },
    branding: {
      logoUrl: { type: String, default: "", trim: true },
      faviconUrl: { type: String, default: "", trim: true },
    },
    business: {
      name: { type: String, default: "Cares Bangladesh", trim: true },
      tagline: { type: String, default: "Accept. Understand. Love", trim: true },
      phone: { type: String, default: "01765-498585", trim: true },
      whatsapp: { type: String, default: "8801765498585", trim: true },
      email: { type: String, default: "carebangladeshinfo@gmail.com", trim: true },
      address: {
        type: String,
        default: "North lane from Sabujbag police station, Sub-Post office goli, Jhinuk, 117, Middle Basabo, Sabujbag., Dhaka, Bangladesh, 1214",
        trim: true,
      },
      workingHours: { type: String, default: "Sat - Thu: 9:00 AM - 7:00 PM", trim: true },
      websiteUrl: { type: String, default: "https://caresbangladesh.com", trim: true },
      facebookUrl: { type: String, default: "https://www.facebook.com/caresbangladesh.org", trim: true },
      youtubeUrl: { type: String, default: "https://www.youtube.com/@caresbangladesh", trim: true },
      instagramUrl: { type: String, default: "https://www.instagram.com/caresbangladesh", trim: true },
      linkedinUrl: { type: String, default: "https://www.linkedin.com/company/caresbangladesh", trim: true },
      forwardEmails: [{ type: String, trim: true }],
    },
    cmsAssets: {
      type: Schema.Types.Mixed,
      default: {},
    },
    templates: {
      type: Schema.Types.Mixed,
      default: null,
    },
    appearance: {
      primaryColor: { type: String, default: "", trim: true },
      radius: { type: String, default: "", trim: true },
      background: { type: String, default: "", trim: true },
    },
    metaPixel: {
      pixelId: {
        type: String,
        default: "",
        trim: true,
      },
      accessToken: {
        type: String,
        default: "",
        trim: true,
      },
      testEventCode: {
        type: String,
        default: "",
        trim: true,
      },
      isEnabled: {
        type: Boolean,
        default: true,
      },
      enableBrowserPixel: {
        type: Boolean,
        default: true,
      },
      enableCapi: {
        type: Boolean,
        default: true,
      },
      advancedMatching: {
        type: Boolean,
        default: true,
      },
      events: {
        pageView: { type: Boolean, default: true },
        viewContent: { type: Boolean, default: true },
        contact: { type: Boolean, default: true },
        schedule: { type: Boolean, default: true },
        lead: { type: Boolean, default: true },
        purchase: { type: Boolean, default: true },
      },
      purchaseValue: {
        type: Number,
        default: 0,
        min: 0,
      },
      currency: {
        type: String,
        default: "BDT",
        trim: true,
      },
      lastVerifiedAt: {
        type: Date,
        default: null,
      },
      lastTestStatus: {
        type: String,
        enum: ["connected", "failed", "untested"],
        default: "untested",
      },
      lastTestMessage: {
        type: String,
        default: "",
      },
    },
    tiktokPixel: {
      pixelId: {
        type: String,
        default: "",
        trim: true,
      },
      accessToken: {
        type: String,
        default: "",
        trim: true,
      },
      testEventCode: {
        type: String,
        default: "",
        trim: true,
      },
      isEnabled: {
        type: Boolean,
        default: true,
      },
      enableBrowserPixel: {
        type: Boolean,
        default: true,
      },
      enableEventsApi: {
        type: Boolean,
        default: true,
      },
      advancedMatching: {
        type: Boolean,
        default: true,
      },
      lastVerifiedAt: {
        type: Date,
        default: null,
      },
      lastTestStatus: {
        type: String,
        enum: ["connected", "failed", "untested"],
        default: "untested",
      },
      lastTestMessage: {
        type: String,
        default: "",
      },
    },
    googleAnalytics: {
      measurementId: {
        type: String,
        default: "",
        trim: true,
      },
      gtmId: {
        type: String,
        default: "",
        trim: true,
      },
      propertyId: {
        type: String,
        default: "",
        trim: true,
      },
      streamName: {
        type: String,
        default: "",
        trim: true,
      },
      isEnabled: {
        type: Boolean,
        default: true,
      },
      enhancedMeasurement: {
        type: Boolean,
        default: true,
      },
      lastVerifiedAt: {
        type: Date,
        default: null,
      },
    },
    seo: {
      metaTitle: {
        type: String,
        default: "",
        trim: true,
      },
      metaDescription: {
        type: String,
        default: "",
        trim: true,
      },
      keywords: [
        {
          type: String,
          trim: true,
        },
      ],
      ogImage: {
        type: String,
        default: "",
        trim: true,
      },
      siteName: {
        type: String,
        default: "",
        trim: true,
      },
      twitterHandle: {
        type: String,
        default: "",
        trim: true,
      },
      canonicalBaseUrl: {
        type: String,
        default: "",
        trim: true,
      },
      robotsTxt: {
        type: String,
        default: "",
        trim: true,
      },
      gscVerificationCode: {
        type: String,
        default: "",
        trim: true,
      },
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id?.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

export const StoreSettingsModel =
  mongoose.models.StoreSettings || model("StoreSettings", storeSettingsSchema);
