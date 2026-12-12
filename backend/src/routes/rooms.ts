import { Router } from "express";
import { customAlphabet } from "../utils/id";
import { Room } from "../models/Room";
import { requireAuth, AuthedRequest } from "../middleware/auth";

const router = Router();
const generateRoomId = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 8);

// Create a new room; the creator becomes the host.
router.post("/", requireAuth, async (req: AuthedRequest, res) => {
  const { name } = req.body as { name?: string };
  const roomId = generateRoomId();

  const room = await Room.create({
    roomId,
    name: name || `Room ${roomId}`,
    hostId: req.user!.userId,
    collaborators: [
      { userId: req.user!.userId, username: req.user!.username, role: "host" },
    ],
  });

  res.status(201).json(room);
});

// Fetch room metadata; auto-joins the caller as a collaborator if not
// already a member (keeps the demo frictionless for anyone with the link).
router.get("/:roomId", requireAuth, async (req: AuthedRequest, res) => {
  const room = await Room.findOne({ roomId: req.params.roomId });
  if (!room) return res.status(404).json({ error: "room not found" });

  const alreadyMember = room.collaborators.some(
    (c) => c.userId.toString() === req.user!.userId
  );
  if (!alreadyMember) {
    room.collaborators.push({
      userId: req.user!.userId as any,
      username: req.user!.username,
      role: "collaborator",
    });
    await room.save();
  }

  res.json(room);
});

export default router;
