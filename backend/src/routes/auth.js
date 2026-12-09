import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = Router();
const safeUser = (u) => ({ id: u._id, name: u.name, username: u.username, email: u.email, about: u.about, avatarUrl: u.avatarUrl });

router.post("/register", async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password || password.length < 8)
      return res.status(400).json({ message: "Name, username, email and password (8+ characters) are required." });
    const normalizedUsername = username.toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_.]{3,24}$/.test(normalizedUsername))
      return res.status(400).json({ message: "Username must be 3–24 characters: letters, numbers, _ or ." });
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username: normalizedUsername }] });
    if (exists) return res.status(409).json({ message: "Email or username is already registered." });
    const user = await User.create({ name, username: normalizedUsername, email, passwordHash: await bcrypt.hash(password, 12) });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: safeUser(user) });
  } catch (e) { res.status(500).json({ message: "Could not create account." }); }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash)))
    return res.status(401).json({ message: "Invalid email or password." });
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: safeUser(user) });
});

router.get("/me", auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user: safeUser(user) });
});

export default router;
