import { Router } from "express";
import {
  listNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from "../controllers/NotificationController.js";
import { authenticateToken, authorizeRoles } from "../middlewares/auth.middleware.js";

const notificationRouter = Router();

notificationRouter.use(authenticateToken);

notificationRouter.get("/", listNotifications);
notificationRouter.patch("/read-all", markAllNotificationsRead);
notificationRouter.patch("/:id/read", markNotificationRead);
notificationRouter.post("/", authorizeRoles("Owner", "Admin"), createNotification);
notificationRouter.delete("/:id", authorizeRoles("Owner", "Admin"), deleteNotification);

export default notificationRouter;
