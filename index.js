//==================== Imports ===================
import "dotenv/config";

// Validate critical environment variables before starting
const criticalEnvs = ["MONGODB_URL", "JWT_SECRET_KEY", "CLIENT_ORIGIN"];
const missingEnvs = criticalEnvs.filter((key) => !process.env[key]);

if (missingEnvs.length > 0) {
  console.error(`❌ Missing critical environment variables: ${missingEnvs.join(", ")}`);
  process.exit(1);
}

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { Server } from "socket.io";

import { authRoutes } from "./src/routes/authRoutes.js";
import { postRoutes } from "./src/routes/postRoutes.js";
import { userRoutes } from "./src/routes/userRoutes.js";
import { notificationRoutes } from "./src/routes/notificationRoutes.js";
import { initIo } from "./src/socket/socket.js";

//==================== App ===================
const app = express();

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION");
  console.error(err);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION");
  console.error(err);
});

const corsOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

//==================== Database ===================
let mongoConnected = false;

mongoose
  .connect(process.env.MONGODB_URL)
  .then(() => {
    mongoConnected = true;
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.error("MongoDB Connection Error:");
    console.error(err);
    // Continue startup - routes will handle DB errors individually
  });

//==================== Routes ===================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/notifications", notificationRoutes);

//==================== HTTP Server ===================
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

initIo(io);

//==================== Start Server ===================
const PORT = process.env.PORT || 3300;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});