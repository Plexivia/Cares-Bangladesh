import { NotificationModel } from "../models/notification.model.js";
import { emitNotification } from "../socket.js";
import { logger } from "../config/logger.js";

// Matches notifications addressed to this user plus the broadcast ones
function scopeFilter(userDid) {
  const base = { active: true };
  if (!userDid) return base;
  return { ...base, $or: [{ targetDids: { $size: 0 } }, { targetDids: userDid }] };
}

// GET /api/v1/notifications?limit=10&userDid=...
export const listNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(Number.parseInt(req.query.limit ?? "10", 10) || 10, 100);
    const userDid = req.query.userDid || req.user?.did || "";

    const filter = scopeFilter(userDid);
    const [items, unreadCount] = await Promise.all([
      NotificationModel.find(filter).sort({ createdAt: -1 }).limit(limit),
      NotificationModel.countDocuments({ ...filter, isRead: false }),
    ]);

    return res.json({
      success: true,
      status: "success",
      data: items.map((doc) => doc.toJSON()),
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/notifications
export const createNotification = async (req, res, next) => {
  try {
    const { title, message = "", type = "info", category = "system", link = "", targetDids = [], meta = {} } = req.body ?? {};

    if (!title) {
      return res.status(400).json({ status: "error", message: "title is required" });
    }

    const notification = await NotificationModel.create({
      title,
      message,
      type,
      category,
      link,
      targetDids: Array.isArray(targetDids) ? targetDids.filter(Boolean) : [],
      createdByDid: req.user?.did || "",
      meta,
    });

    emitNotification(notification);

    return res.status(201).json({ success: true, status: "success", data: notification.toJSON() });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/notifications/read-all
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const userDid = req.query.userDid || req.user?.did || "";
    const result = await NotificationModel.updateMany(
      { ...scopeFilter(userDid), isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.json({ success: true, status: "success", modified: result.modifiedCount ?? 0 });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/notifications/:id/read  (id is a did or a Mongo _id)
export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { $or: [{ did: id }, { _id: id }] } : { did: id };

    const notification = await NotificationModel.findOneAndUpdate(
      query,
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ status: "error", message: "Notification not found" });
    }

    return res.json({ success: true, status: "success", data: notification.toJSON() });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/notifications/:id — soft delete so history stays intact
export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { $or: [{ did: id }, { _id: id }] } : { did: id };

    const notification = await NotificationModel.findOneAndUpdate(query, { $set: { active: false } }, { new: true });
    if (!notification) {
      return res.status(404).json({ status: "error", message: "Notification not found" });
    }

    return res.json({ success: true, status: "success" });
  } catch (error) {
    return next(error);
  }
};

/**
 * Server-side helper: store a notification and push it live.
 * Use this from other services instead of touching the model directly.
 */
export async function pushNotification({ title, message = "", type = "info", category = "system", link = "", targetDids = [], createdByDid = "", meta = {} }) {
  try {
    if (!title) return null;
    const notification = await NotificationModel.create({
      title,
      message,
      type,
      category,
      link,
      targetDids: Array.isArray(targetDids) ? targetDids.filter(Boolean) : [],
      createdByDid,
      meta,
    });
    emitNotification(notification);
    return notification;
  } catch (err) {
    logger.error({ err }, "Failed to push notification");
    return null;
  }
}
