import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { UserModel } from "./models/user.model.js";

let ioInstance = null;

const ROOM_PREFIX = "user:";
const BROADCAST_ROOM = "dashboard";

// Resolves the staff user behind a socket handshake, if any
async function authenticateHandshake(socket) {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.query?.token ||
      (socket.handshake.headers?.authorization
        ? socket.handshake.headers.authorization.replace(/^Bearer\s+/i, "")
        : null);

    if (!token) return null;

    const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
    const userId = payload.userId || payload.id || payload.sub;
    if (!userId) return null;

    const user = await UserModel.findById(userId).lean();
    if (!user || user.isActive === false) return null;

    return {
      id: user._id.toString(),
      did: user.did,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  } catch {
    return null;
  }
}

// Attaches the Socket.IO gateway to the running HTTP server
export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    transports: ["websocket", "polling"],
    cors: {
      origin: true,
      credentials: true,
      methods: ["GET", "POST"],
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  ioInstance = io;

  io.on("connection", async (socket) => {
    const user = await authenticateHandshake(socket);
    if (user) {
      socket.data.user = user;
      if (user.did) socket.join(`${ROOM_PREFIX}${user.did}`);
    }
    socket.join(BROADCAST_ROOM);

    logger.info({ socketId: socket.id, user: user?.email || "anonymous" }, "Socket.IO client connected");

    // The admin client joins its personal room once it knows the cached user
    socket.on("join_room", (payload) => {
      const userDid = typeof payload === "string" ? payload : payload?.userDid;
      if (userDid) socket.join(`${ROOM_PREFIX}${userDid}`);
    });

    socket.on("leave_room", (payload) => {
      const userDid = typeof payload === "string" ? payload : payload?.userDid;
      if (userDid) socket.leave(`${ROOM_PREFIX}${userDid}`);
    });

    socket.on("disconnect", (reason) => {
      logger.debug({ socketId: socket.id, reason }, "Socket.IO client disconnected");
    });
  });

  return io;
}

export function getIO() {
  return ioInstance;
}

/**
 * Pushes a stored notification to the dashboards that should see it.
 * With no targetDids the notification goes to every connected dashboard.
 */
export function emitNotification(notification) {
  if (!ioInstance || !notification) return;

  const payload =
    typeof notification.toJSON === "function" ? notification.toJSON() : notification;

  const targets = Array.isArray(payload.targetDids) ? payload.targetDids.filter(Boolean) : [];

  try {
    if (targets.length) {
      for (const did of targets) {
        ioInstance.to(`${ROOM_PREFIX}${did}`).emit("new_notification", payload);
      }
    } else {
      ioInstance.to(BROADCAST_ROOM).emit("new_notification", payload);
    }
  } catch (err) {
    logger.error({ err }, "Failed to emit notification over Socket.IO");
  }
}

// Sends any named event to every connected dashboard
export function broadcastEvent(event, data) {
  if (!ioInstance || !event) return;
  ioInstance.to(BROADCAST_ROOM).emit(event, data);
}
