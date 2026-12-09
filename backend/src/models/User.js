import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 24 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  about: { type: String, default: "Hey there! I am using CJ.", maxlength: 140 },
  avatarUrl: { type: String, default: "" },
  lastSeen: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
