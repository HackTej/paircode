# PairCode — Real-Time Collaborative Code Editor

**🔴 Live demo:** https://paircode-drab.vercel.app

*(Note: the backend runs on Render's free tier, which spins down after inactivity — the first load may take 30–50 seconds to wake up.)*

![PairCode screenshot](./screenshot.png)

Multiple people editing the same file at once, with live cursors, presence,
and in-room chat — built with React, TypeScript, Node/Express, Socket.io,
Yjs, and MongoDB.

## How it's wired together

- **Document sync (CRDT)** — [Yjs](https://docs.yjs.dev/) keeps every
  client's copy of the code in sync and merges concurrent edits without
  conflicts. The frontend binds a CodeMirror 6 editor to a shared `Y.Text`
  via `y-codemirror.next`; the backend runs a `y-websocket` server on the
  `/yjs/<roomId>` path so each room gets its own document.
- **Live cursors** — carried by Yjs's "awareness" protocol over the same
  WebSocket connection used for document sync, so remote cursors move with
  zero extra plumbing.
- **Presence & chat** — a separate [Socket.io](https://socket.io/)
  connection (authenticated with the same JWT used for the REST API) handles
  who's currently in the room and the room's chat log.
- **Persistence** — MongoDB stores room metadata (name, host, collaborator
  roles) and a periodic snapshot of each room's Yjs document state, so
  content survives a server restart.
- **Auth** — JWT-based; the user who creates a room is its `host`, anyone
  else who opens the room link becomes a `collaborator`.

```
┌──────────────┐        /api/auth, /api/rooms (REST, JWT)
│   React App   │ ───────────────────────────────────────▶ Express
│  (CodeMirror) │
│               │ ────────────── Socket.io (presence, chat) ───▶ Node server
│               │
│               │ ─────────── y-websocket (/yjs/<roomId>) ──────▶ Yjs doc
└──────────────┘                                           (persisted to
                                                              MongoDB)
```

## Project layout

```
paircode/
  backend/     Express + Socket.io + y-websocket + MongoDB (TypeScript)
  frontend/    React + TypeScript + CodeMirror 6 + Yjs (Vite)
```

## Running locally

### 1. MongoDB
You need a MongoDB instance reachable at `MONGO_URI` (a free
[MongoDB Atlas](https://www.mongodb.com/atlas) cluster works, or run one
locally with `mongod` / Docker: `docker run -p 27017:27017 mongo`).

### 2. Backend

```bash
cd backend
cp .env.example .env     # edit MONGO_URI / JWT_SECRET if needed
npm install
npm run dev              # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env     # VITE_API_BASE=http://localhost:4000
npm install
npm run dev               # http://localhost:5173
```

Open `http://localhost:5173` in two browser windows (or two browsers), log
in as two different users, create a room in one, then open the same
`?room=<id>` URL in the other — edits, cursors, and chat all sync live.

## REST API

| Method | Path                | Auth | Description                          |
|--------|---------------------|------|----------------------------------------|
| POST   | `/api/auth/register`| no   | Create an account                     |
| POST   | `/api/auth/login`   | no   | Get a JWT                             |
| POST   | `/api/rooms`        | yes  | Create a room (caller becomes host)   |
| GET    | `/api/rooms/:roomId`| yes  | Fetch room info (auto-joins caller)   |

## Socket.io events

| Event            | Direction        | Payload                              |
|-------------------|------------------|---------------------------------------|
| `join-room`       | client → server  | `roomId: string`                      |
| `presence-update` | server → clients | `string[]` of usernames in the room   |
| `cursor-move`     | both ways        | `{ line, column }`                    |
| `chat-message`    | both ways        | `string` (outgoing) / `{username, text, at}` (incoming) |

## Possible extensions

- Add a real file tree (multiple files per room) instead of a single buffer
- Sandboxed code execution ("Run" button) per room
- Role-based permissions beyond host/collaborator (e.g. read-only viewers)
- Replace polling-free full Yjs state snapshot with incremental update log

## License

MIT
