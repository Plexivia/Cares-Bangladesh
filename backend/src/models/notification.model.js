import mongoose, { Schema, model } from "mongoose";
import crypto from "crypto";

// Live dashboard notification. `did` is the public identifier the admin client uses.
const notificationSchema = new Schema(
  {
    did: {
      type: String,
      unique: true,
      index: true,
      default: () => `did:cares:notif:${crypto.randomBytes(12).toString("hex")}`,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, default: "", trim: true },
    // Maps to the toast variant used by the admin notification store
    type: {
      type: String,
      enum: ["info", "success", "warning", "danger", "error"],
      default: "info",
    },
    category: { type: String, default: "system", trim: true },
    link: { type: String, default: "", trim: true },
    // Empty means the notification is broadcast to every dashboard user
    targetDids: { type: [String], default: [], index: true },
    createdByDid: { type: String, default: "", trim: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
    active: { type: Boolean, default: true, index: true },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret.did || ret._id?.toString();
        return ret;
      },
    },
  }
);

notificationSchema.index({ createdAt: -1 });

export const NotificationModel =
  mongoose.models.Notification || model("Notification", notificationSchema);
