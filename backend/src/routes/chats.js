import { Router } from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.get("/", auth, async (req, res) => {
  const conversations = await Conversation.find({ participants: req.userId })
    .populate("participants", "name username avatarUrl")
    .populate({ path: "lastMessage", populate: { path: "sender", select: "name username" } })
    .sort({ updatedAt: -1 });
  res.json({ conversations });
});

router.post("/with/:userId", auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId) || req.params.userId === String(req.userId))
    return res.status(400).json({ message: "Invalid recipient" });
  const other = await User.findById(req.params.userId);
  if (!other) return res.status(404).json({ message: "User not found" });
  let conversation = await Conversation.findOne({ participants: { $all: [req.userId, other._id], $size: 2 } });
  if (!conversation) conversation = await Conversation.create({ participants: [req.userId, other._id] });
  conversation = await Conversation.findById(conversation._id).populate("participants", "name username avatarUrl");
  res.json({ conversation });
});

router.get("/:id/messages", auth, async (req, res) => {
  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.userId });
  if (!conversation) return res.status(404).json({ message: "Conversation not found" });
  const messages = await Message.find({ conversation: conversation._id })
    .populate("sender", "name username avatarUrl").sort({ createdAt: 1 }).limit(200);
  res.json({ messages });
});

export default router;
