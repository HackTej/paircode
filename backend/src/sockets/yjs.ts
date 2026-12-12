import http from "http";
import { WebSocketServer } from "ws";
// y-websocket's server utils ship without published types; the require
// keeps TypeScript from blocking the build on a missing .d.ts.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { setupWSConnection, setPersistence } = require("y-websocket/bin/utils");
import * as Y from "yjs";
import { Snapshot } from "../models/Snapshot";

/**
 * Wires up the Yjs CRDT document-sync endpoint. Each room gets its own
 * Y.Doc, keyed by the URL path (/yjs/<roomId>). Document state (and cursor
 * "awareness") is kept in memory per doc and broadcast to every connected
 * client by y-websocket; we hook bindState/writeState so a room's content
 * survives a server restart by snapshotting it to MongoDB.
 */
export function attachYjsServer(server: http.Server): void {
  setPersistence({
    bindState: async (docName: string, ydoc: Y.Doc) => {
      const existing = await Snapshot.findOne({ roomId: docName });
      if (existing?.state) {
        Y.applyUpdate(ydoc, new Uint8Array(existing.state));
      }
    },
    writeState: async (docName: string, ydoc: Y.Doc) => {
      const state = Buffer.from(Y.encodeStateAsUpdate(ydoc));
      await Snapshot.findOneAndUpdate(
        { roomId: docName },
        { state, updatedAt: new Date() },
        { upsert: true }
      );
    },
  });

  const wss = new WebSocketServer({ noServer: true });
  wss.on("connection", (conn: any, req: any) => {
    setupWSConnection(conn, req);
  });

  server.on("upgrade", (request, socket, head) => {
    const { pathname } = new URL(request.url || "", "http://localhost");
    if (!pathname.startsWith("/yjs/")) return; // let socket.io's own upgrade handler take it

    // Strip the /yjs prefix so setupWSConnection sees the bare room id as
    // the doc name (it reads req.url itself).
    request.url = pathname.replace(/^\/yjs/, "");
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  });
}
