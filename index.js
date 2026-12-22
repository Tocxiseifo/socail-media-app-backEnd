console.log("=== INDEX FILE STARTED ===");
//====================Imports===================
import express from 'express'
import 'dotenv/config'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import cors from 'cors'
import { authRoutes } from './src/routes/authRoutes.js'
import { postRoutes } from './src/routes/postRoutes.js'
import { userRoutes } from './src/routes/userRoutes.js'
import { notificationRoutes } from './src/routes/notificationRoutes.js'
import {createServer} from "http"
import { Server } from 'socket.io'
import { initIo } from './src/socket/socket.js'
import cookieParser from 'cookie-parser'


//================Init server===================
const app = express()
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000", credentials: true }))
app.use(express.json());
app.use(cookieParser())
dotenv.config()

//===================Init DataBase==============
console.log("Starting server...");
console.log("MONGODB_URL exists:", !!process.env.MONGODB_URL);
const DatabaseUrl = process.env.MONGODB_URL
await mongoose
  .connect(process.env.MONGODB_URL, {
    serverSelectionTimeoutMS: 5000,
  })
  .then(() => {
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.error("❌ MongoDB Connection Error");
    console.error(err);
  });
console.log("MONGODB_URL:", !!process.env.MONGODB_URL);
console.log("CLIENT_ORIGIN:", process.env.CLIENT_ORIGIN);
//===============routes===========================
app.use('/api/auth' , authRoutes)
app.use('/api/users' , userRoutes)
app.use('/api/posts' , postRoutes)
app.use('/api/notifications' , notificationRoutes)



//=====================server=====================
const server  =  createServer(app) //createserver() and make the value for it the app we made from express to make websocket

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:3004",
    credentials: true,
  },
});

initIo(io);
//===============run the server===============
const port = process.env.PORT || 3300;

server.listen(port , () => {
  console.log(`Server is running on port ${port}`);
});
console.log("Server listen called");