import { Schema, model, Document, Types } from "mongoose";

export type CollaboratorRole = "host" | "collaborator";

export interface ICollaborator {
  userId: Types.ObjectId;
  username: string;
  role: CollaboratorRole;
}

export interface IFile {
  name: string;
  language: string;
}

export interface IRoom extends Document {
  roomId: string; // short shareable code, also used as the Yjs doc name
  name: string;
  hostId: Types.ObjectId;
  collaborators: ICollaborator[];
  files: IFile[];
  createdAt: Date;
}

const collaboratorSchema = new Schema<ICollaborator>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true },
    role: { type: String, enum: ["host", "collaborator"], default: "collaborator" },
  },
  { _id: false }
);

const fileSchema = new Schema<IFile>(
  {
    name: { type: String, required: true },
    language: { type: String, default: "javascript" },
  },
  { _id: false }
);

const roomSchema = new Schema<IRoom>({
  roomId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  hostId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  collaborators: { type: [collaboratorSchema], default: [] },
  files: { type: [fileSchema], default: [{ name: "main.js", language: "javascript" }] },
  createdAt: { type: Date, default: Date.now },
});

export const Room = model<IRoom>("Room", roomSchema);
