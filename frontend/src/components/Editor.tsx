import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, basicSetup } from "codemirror";
import { javascript } from "@codemirror/lang-javascript";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { yCollab } from "y-codemirror.next";
import { API_BASE } from "../api/auth";

interface EditorProps {
  roomId: string;
  username: string;
  onCursorMove?: (line: number, column: number) => void;
}

// Binds a CodeMirror 6 instance to a shared Yjs text type, synced over a
// WebSocket connection to the backend's /yjs/<roomId> endpoint. yCollab
// handles both the CRDT text sync and rendering remote users' cursors.
export default function CollabEditor({ roomId, username, onCursorMove }: EditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const ydoc = new Y.Doc();
    const wsUrl = API_BASE.replace(/^http/, "ws") + "/yjs";
    const provider = new WebsocketProvider(wsUrl, roomId, ydoc);

    provider.awareness.setLocalStateField("user", {
      name: username,
      color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`,
    });

    const yText = ydoc.getText("codemirror");

    const state = EditorState.create({
      doc: yText.toString(),
      extensions: [
        basicSetup,
        javascript(),
        yCollab(yText, provider.awareness),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet && onCursorMove) {
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            onCursorMove(line.number, pos - line.from);
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });

    return () => {
      view.destroy();
      provider.disconnect();
      ydoc.destroy();
    };
  }, [roomId, username]);

  return <div className="editor-container" ref={containerRef} />;
}
