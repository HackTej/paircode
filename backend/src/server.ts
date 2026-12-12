import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import { Server as SocketIOServer } from "socket.io";

import { connectDB } from "./config/db";
import authRoutes from "./routes/auth";
import roomRoutes from "./routes/rooms";
import { registerCollabHandlers } from "./sockets/collab";
import { attachYjsServer } from "./sockets/yjs";

const PORT = Number(process.env.PORT) || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

async function main() {
  await connectDB();

  const app = express();
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/rooms", roomRoutes);

  const server = http.createServer(app);

  const io = new SocketIOServer(server, { cors: { origin: CORS_ORIGIN } });
  registerCollabHandlers(io);

  // Yjs document sync lives on its own WebSocket path (/yjs/<roomId>),
  // sharing the same HTTP server/port as Express and Socket.io.
  attachYjsServer(server);

  server.listen(PORT, () => {
    console.log(`[paircode] backend listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
