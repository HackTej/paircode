import { useState, FormEvent } from "react";
import { ChatMessage } from "../hooks/useSocket";

interface RoomBarProps {
  roomId: string;
  presence: string[];
  messages: ChatMessage[];
  onSend: (text: string) => void;
}

export default function RoomBar({ roomId, presence, messages, onSend }: RoomBarProps) {
  const [text, setText] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText("");
  }

  return (
    <aside className="room-bar">
      <div className="room-id">
        Room: <code>{roomId}</code>
      </div>

      <h3>Online ({presence.length})</h3>
      <ul className="presence-list">
        {presence.map((name, i) => (
          <li key={i}>{name}</li>
        ))}
      </ul>

      <h3>Chat</h3>
      <div className="chat-log">
        {messages.map((m, i) => (
          <div key={i} className="chat-message">
            <strong>{m.username}:</strong> {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="chat-form">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message the room..."
        />
        <button type="submit">Send</button>
      </form>
    </aside>
  );
}
