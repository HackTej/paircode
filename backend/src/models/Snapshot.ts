import { Schema, model, Document } from "mongoose";

// Stores the serialized Yjs CRDT state for a room so editor content survives
// a server restart (written by sockets/yjsPersistence.ts).
export interface ISnapshot extends Document {
  roomId: string;
  state: Buffer;
  updatedAt: Date;
}

const snapshotSchema = new Schema<ISnapshot>({
  roomId: { type: String, required: true, unique: true, index: true },
  state: { type: Buffer, required: true },
  updatedAt: { type: Date, default: Date.now },
});

export const Snapshot = model<ISnapshot>("Snapshot", snapshotSchema);
