import "dotenv/config";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { createModel } from "../shared/llm.js";
import { createApp } from "./app.js";
mongoose.set("bufferCommands", false);
try {
  const model = createModel();
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lnd_week2",
    { serverSelectionTimeoutMS: 5000 },
  );
  const server = createApp({
    model,
    dist: fileURLToPath(new URL("./dist", import.meta.url)),
  }).listen(Number(process.env.PORT || 3002), "127.0.0.1", () =>
    console.log("Week 2 listening on localhost."),
  );
  async function stop() {
    server.close();
    await mongoose.disconnect();
  }
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch {
  console.error(
    "Startup failed. Check GEMINI_API_KEY and MONGODB_URI; no credentials are logged.",
  );
  process.exitCode = 1;
}
