import { Server as SocketServer } from "socket.io";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import * as jose from "jose";

// ─── Socket Event Names (keep in sync with frontend WebSocketProvider) ────────

export const SOCKET_EVENTS = {
  // Server → Client
  VIDEO_PROGRESS:    "video.rendering.progress",
  VIDEO_COMPLETED:   "video.completed",
  VIDEO_FAILED:      "video.failed",
  BATCH_PROGRESS:    "batch.job.progress",
  NOTIFICATION_NEW:  "notification.new",
} as const;

// ─── Global io instance (accessed by handlers/workers via emit helpers) ───────

let io: SocketServer | null = null;

export function getSocketServer(): SocketServer | null {
  return io;
}

// ─── Emit helpers (called from domain handlers/workers) ──────────────────────

export function emitVideoProgress(workspaceId: string, data: {
  videoId: string; progress: number; status: string;
}) {
  io?.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.VIDEO_PROGRESS, data);
}

export function emitVideoCompleted(workspaceId: string, data: { videoId: string }) {
  io?.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.VIDEO_COMPLETED, data);
}

export function emitVideoFailed(workspaceId: string, data: { videoId: string; reason: string }) {
  io?.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.VIDEO_FAILED, data);
}

export function emitBatchProgress(workspaceId: string, data: {
  jobId: string; completedVideos: number; failedVideos: number; status: string;
}) {
  io?.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.BATCH_PROGRESS, data);
}

export function emitNotification(workspaceId: string, data: {
  title: string; message: string;
}) {
  io?.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.NOTIFICATION_NEW, data);
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

/**
 * Attaches socket.io to the Bun HTTP server.
 *
 * Authentication: JWT from socket.auth.token is verified on connection.
 * Room strategy: each socket joins a workspace-specific room.
 *   workspace:{workspaceId}
 * This means emitting to `workspace:${id}` reaches all tabs/devices of that workspace.
 */
export function createSocketServer(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bunServer: any,
  opts: { env: Env; logger: Logger }
): SocketServer {
  const origins = opts.env.CORS_ORIGINS.split(",").map((o) => o.trim());

  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  io = new SocketServer(bunServer, {
    cors: {
      origin: opts.env.NODE_ENV === "development" ? "*" : origins,
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // JWT public key cache (same pattern as auth.middleware.ts)
  let cachedPublicKey: jose.KeyLike | undefined;
  async function getPublicKey(): Promise<jose.KeyLike> {
    if (cachedPublicKey) return cachedPublicKey;
    const pem = Buffer.from(opts.env.JWT_PUBLIC_KEY, "base64").toString("utf-8");
    cachedPublicKey = await jose.importSPKI(pem, "RS256");
    return cachedPublicKey;
  }

  // ── JWT Auth Middleware ────────────────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth["token"] as string | undefined;
      if (!token) return next(new Error("No auth token provided"));

      const publicKey = await getPublicKey();
      const { payload } = await jose.jwtVerify(token, publicKey, { algorithms: ["RS256"] });

      // Attach workspace + user ids to the socket for use in handlers
      socket.data["workspaceId"] = payload["workspaceId"] as string;
      socket.data["userId"] = payload["sub"] as string;

      next();
    } catch {
      next(new Error("Invalid or expired auth token"));
    }
  });

  // ── Connection Handler ─────────────────────────────────────────────────────
  io.on("connection", (socket) => {
    const workspaceId = socket.data["workspaceId"] as string;
    const userId = socket.data["userId"] as string;

    if (!workspaceId) {
      socket.disconnect(true);
      return;
    }

    // Join the workspace room — all events are scoped to workspace
    void socket.join(`workspace:${workspaceId}`);

    opts.logger.info(
      { socketId: socket.id, workspaceId, userId },
      "[WebSocket] Client connected"
    );

    socket.on("disconnect", (reason) => {
      opts.logger.debug(
        { socketId: socket.id, workspaceId, reason },
        "[WebSocket] Client disconnected"
      );
    });
  });

  opts.logger.info("[WebSocket] socket.io server attached");
  return io;
}
