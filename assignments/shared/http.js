import express from "express";
import { errorHandler } from "./validation.js";

export function baseApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'",
    );
    // Local single-user app: prevent cross-origin writes from websites.
    const origin = req.get("origin");
    if (
      origin &&
      origin !== `http://${req.get("host")}` &&
      origin !== `https://${req.get("host")}`
    )
      return res
        .status(403)
        .json({ error: "Cross-origin requests are not allowed." });
    next();
  });
  app.use(express.json({ limit: "128kb" }));
  app.use((req, res, next) => {
    if (
      ["POST", "PATCH", "PUT"].includes(req.method) &&
      (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
    )
      return res
        .status(400)
        .json({ error: "Provide a JSON object request body." });
    next();
  });
  return app;
}
export function finishApp(app, dist) {
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "API route not found." }),
  );
  if (dist) app.use(express.static(dist));
  app.use(errorHandler);
  return app;
}
