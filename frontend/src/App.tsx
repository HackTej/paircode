import { useEffect, useState } from "react";
import Login from "./components/Login";
import RoomBar from "./components/RoomBar";
import CollabEditor from "./components/Editor";
import { useCollabSocket } from "./hooks/useSocket";
import { AuthResult, createRoom, fetchRoom } from "./api/auth";

function getRoomIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get("room");
}

export default function App() {
  const [auth, setAuth] = useState<AuthResult | null>(() => {
    const saved = localStorage.getItem("paircode-auth");
    return saved ? JSON.parse(saved) : null;
  });
  const [roomId, setRoomId] = useState<string | null>(getRoomIdFromUrl());
  const [roomName, setRoomName] = useState("");

  const { presence, messages, sendChat, sendCursor } = useCollabSocket(
    auth?.token || "",
    roomId || ""
  );

  useEffect(() => {
    if (auth) localStorage.setItem("paircode-auth", JSON.stringify(auth));
  }, [auth]);

  useEffect(() => {
    if (!auth || !roomId) return;
    // Joins (or confirms membership in) the room so it shows up for this user.
    fetchRoom(auth.token, roomId).catch(() => setRoomId(null));
  }, [auth, roomId]);

  if (!auth) {
    return <Login onAuthed={setAuth} />;
  }

  if (!roomId) {
    return (
      <div className="landing">
        <h1>PairCode</h1>
        <p>Signed in as {auth.user.username}</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const room = await createRoom(auth.token, roomName || "Untitled room");
            const url = new URL(window.location.href);
            url.searchParams.set("room", room.roomId);
            window.history.pushState({}, "", url);
            setRoomId(room.roomId);
          }}
        >
          <input
            placeholder="Room name"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />
          <button type="submit">Create room</button>
        </form>
        <p className="hint">
          Or open a link someone shared with you, e.g.{" "}
          <code>?room=abc12345</code>
        </p>
      </div>
    );
  }

  return (
    <div className="workspace">
      <CollabEditor
        roomId={roomId}
        username={auth.user.username}
        onCursorMove={sendCursor}
      />
      <RoomBar
        roomId={roomId}
        presence={presence}
        messages={messages}
        onSend={sendChat}
      />
    </div>
  );
}
