import jwt from "jsonwebtoken";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

export function configureSockets(io) {
  const online = new Map();

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = String(payload.userId);
      next();
    } catch { next(new Error("Unauthorized")); }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);
    online.set(userId, (online.get(userId) || 0) + 1);
    io.emit("presence:update", { userId, online: true });

    socket.on("conversation:join", async (conversationId) => {
      const allowed = await Conversation.exists({ _id: conversationId, participants: userId });
      if (allowed) socket.join(`conversation:${conversationId}`);
    });

    socket.on("message:send", async ({ conversationId, text }, ack = () => {}) => {
      try {
        const body = String(text || "").trim();
        if (!body || body.length > 5000) return ack({ error: "Message must be 1–5000 characters." });
        const conversation = await Conversation.findOne({ _id: conversationId, participants: userId });
        if (!conversation) return ack({ error: "Conversation not found." });
        const message = await Message.create({ conversation: conversationId, sender: userId, text: body });
        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();
        await conversation.save();
        const populated = await Message.findById(message._id).populate("sender", "name username avatarUrl");
        io.to(`conversation:${conversationId}`).emit("message:new", populated);
        for (const participant of conversation.participants) {
          io.to(`user:${participant}`).emit("chat:updated", { conversationId, message: populated });
        }
        ack({ message: populated });
      } catch { ack({ error: "Message could not be sent." }); }
    });

    socket.on("typing:start", ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", { conversationId, userId, typing: true });
    });
    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", { conversationId, userId, typing: false });
    });

    socket.on("disconnect", async () => {
      const count = (online.get(userId) || 1) - 1;
      if (count <= 0) {
        online.delete(userId);
        await User.findByIdAndUpdate(userId, { lastSeen: new Date() }).catch(() => {});
        io.emit("presence:update", { userId, online: false });
      } else online.set(userId, count);
    });
  });
}
