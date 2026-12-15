import express, { type Express } from "express";
import cors from "cors";
import { corsOrigins, env } from "./config/env";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFound";
import { createRouter } from "./routes";

/** Options for createApp — primarily for integration tests. */
export interface AppOptions {
  /** Overrides env-driven rate limits (auth + Phase 5 mutations). */
  rateLimits?: {
    register?: { windowMs: number; max: number };
    login?: { windowMs: number; max: number };
    quizSubmit?: { windowMs: number; max: number };
    progressMutation?: { windowMs: number; max: number };
  };
}

/**
 * Express application factory. Server bootstrap (listen + signals) lives in
 * server.ts so the composition stays testable.
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(express.json({ limit: "1mb" }));
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  app.use(requestLogger);

  app.use(createRouter(options));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
