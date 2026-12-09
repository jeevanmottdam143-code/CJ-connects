import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import chatRoutes from "./routes/chats.js";
import { configureSockets } from "./sockets/index.js";

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:5173",
  "https://cj-connects-1.onrender.com",
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map(origin => origin.trim())
    : [])
];

const corsOptions = {
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true
};

const io = new Server(server, {
  cors: corsOptions
});

app.use(cors(corsOptions));



app.use(helmet());

app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "CJ Connects Jodi" }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", chatRoutes);
configureSockets(io);

const port = process.env.PORT || 5000;
connectDB().then(() => server.listen(port, () => console.log(`CJ API running on http://localhost:${port}`)))
  .catch((error) => { console.error("Startup failed:", error.message); process.exit(1); });
