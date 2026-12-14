// src/app.ts
// Builds the Express application: global middlewares → routes → 404 → error handler.
// It does NOT start listening (server.ts does that). This keeps the app easy to test.
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./configs/env.js";

const app = express();

app.use(helmet()); // secure HTTP headers
app.use(cors({ origin: env.CORS_ORIGIN === "*" ? "*" : env.CORS_ORIGIN.split(",") }));
app.use(express.json({ limit: "1mb" })); 
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev")); // request logs

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Welcome to FixPulse BD API. See /api/v1/health" });
});
app.get("/api/v1/health", (_req, res) => {
  res.json({ success: true, message: "OK", time: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});


export default app;