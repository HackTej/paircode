import { Server as SocketIOServer, Socket } from "socket.io";
import { verifyToken } from "../middleware/auth";

interface RoomPresence {
  // socket.id -> display name, per room
  [socketId: string]: string;
}

const presenceByRoom = new Map<string, RoomPresence>();

function getRoomPresence(roomId: string): RoomPresence {
  let presence = presenceByRoom.get(roomId);
  if (!presence) {
    presence = {};
    presenceByRoom.set(roomId, presence);
  }
  return presence;
}

/**
 * Registers Socket.io handlers for live presence (who's in the room),
 * cursor-position broadcasting, and in-room chat. Document content itself
 * is synced separately over the Yjs/y-websocket connection (see yjs.ts) —
 * Socket.io here carries everything that isn't CRDT document state.
 */
export function registerCollabHandlers(io: SocketIOServer): void {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("authentication required"));
    try {
      socket.data.user = verifyToken(token);
      next();
    } catch {
      next(new Error("invalid or expired token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = socket.data.user as { userId: string; username: string };

    socket.on("join-room", (roomId: string) => {
      socket.join(roomId);
      socket.data.roomId = roomId;

      const presence = getRoomPresence(roomId);
      presence[socket.id] = user.username;

      io.to(roomId).emit("presence-update", Object.values(presence));
      socket.to(roomId).emit("user-joined", { username: user.username });
    });

    socket.on("cursor-move", (payload: { line: number; column: number }) => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      socket.to(roomId).emit("cursor-move", {
        username: user.username,
        socketId: socket.id,
        ...payload,
      });
    });

    socket.on("chat-message", (text: string) => {
      const roomId = socket.data.roomId;
      if (!roomId || !text?.trim()) return;
      io.to(roomId).emit("chat-message", {
        username: user.username,
        text: text.trim(),
        at: new Date().toISOString(),
      });
    });

    socket.on("disconnect", () => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      const presence = getRoomPresence(roomId);
      delete presence[socket.id];
      io.to(roomId).emit("presence-update", Object.values(presence));
      socket.to(roomId).emit("user-left", { username: user.username });
      if (Object.keys(presence).length === 0) presenceByRoom.delete(roomId);
    });
  });
}
