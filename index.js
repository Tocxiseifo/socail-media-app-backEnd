//==================== Imports ===================
import "dotenv/config";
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
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

//==================== Database ===================
mongoose
  .connect(process.env.MONGODB_URL)
  .then(() => {
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.error("MongoDB Connection Error:");
    console.error(err);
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
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
  },
});

initIo(io);

//==================== Start Server ===================
const PORT = process.env.PORT || 3300;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});