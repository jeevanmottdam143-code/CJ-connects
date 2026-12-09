import { Router } from "express";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = Router();
router.get("/search", auth, async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) return res.json({ users: [] });
  const users = await User.find({
    _id: { $ne: req.userId },
    $or: [
      { name: { $regex: q, $options: "i" } },
      { username: { $regex: q.replace(/^@/, ""), $options: "i" } }
    ]
  }).select("name username about avatarUrl").limit(15);
  res.json({ users });
});
export default router;
