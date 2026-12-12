const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export interface AuthResult {
  token: string;
  user: { id: string; username: string };
}

async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "request failed");
  return data as T;
}

export function register(username: string, password: string): Promise<AuthResult> {
  return postJSON<AuthResult>("/api/auth/register", { username, password });
}

export function login(username: string, password: string): Promise<AuthResult> {
  return postJSON<AuthResult>("/api/auth/login", { username, password });
}

export interface RoomInfo {
  roomId: string;
  name: string;
  files: { name: string; language: string }[];
}

export async function createRoom(token: string, name: string): Promise<RoomInfo> {
  const res = await fetch(`${API_BASE}/api/rooms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "could not create room");
  return data as RoomInfo;
}

export async function fetchRoom(token: string, roomId: string): Promise<RoomInfo> {
  const res = await fetch(`${API_BASE}/api/rooms/${roomId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "room not found");
  return data as RoomInfo;
}

export { API_BASE };
