import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { API_BASE } from "../api/auth";

export interface ChatMessage {
  username: string;
  text: string;
  at: string;
}

export interface CursorInfo {
  username: string;
  socketId: string;
  line: number;
  column: number;
}

export function useCollabSocket(token: string, roomId: string) {
  const socketRef = useRef<Socket | null>(null);
  const [presence, setPresence] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cursors, setCursors] = useState<Record<string, CursorInfo>>({});

  useEffect(() => {
    if (!token || !roomId) return;

    const socket = io(API_BASE, { auth: { token } });
    socketRef.current = socket;

    socket.on("connect", () => socket.emit("join-room", roomId));
    socket.on("presence-update", (names: string[]) => setPresence(names));
    socket.on("chat-message", (msg: ChatMessage) =>
      setMessages((prev) => [...prev, msg])
    );
    socket.on("cursor-move", (cursor: CursorInfo) =>
      setCursors((prev) => ({ ...prev, [cursor.socketId]: cursor }))
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, roomId]);

  const sendChat = (text: string) => socketRef.current?.emit("chat-message", text);
  const sendCursor = (line: number, column: number) =>
    socketRef.current?.emit("cursor-move", { line, column });

  return { presence, messages, cursors, sendChat, sendCursor };
}
