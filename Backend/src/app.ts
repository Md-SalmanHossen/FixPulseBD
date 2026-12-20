// src/app.ts
// Builds the Express application: global middlewares → routes → 404 → error handler.
// It does NOT start listening (server.ts does that). This keeps the app easy to test.
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./configs/env.config.js";
import apiRoutes from './routes/index.js';
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { notFoundHandler } from "./middlewares/notFound.middleware.js";

const app = express();

app.use(helmet()); 

app.use(cors({ origin: env.CORS_ORIGIN === "*" ? "*" : env.CORS_ORIGIN.split(",") }));

app.use(express.json({ limit: "1mb" })); 
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev")); 

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Welcome to FixPulse BD API. See /api/v1/health" });
});

app.use("/api/v1",apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;