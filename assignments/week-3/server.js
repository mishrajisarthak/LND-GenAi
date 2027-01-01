import "dotenv/config";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { createModel } from "../shared/llm.js";
import { createApp } from "./app.js";
mongoose.set("bufferCommands", false);
try {
  const model = createModel();
  const mode = process.env.MEMORY_MODE || "map";
  if (!["map", "mongo"].includes(mode)) throw new Error("Invalid memory mode");
  if (mode === "mongo")
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lnd_week3",
      { serverSelectionTimeoutMS: 5000 },
    );
  const server = createApp({
    model,
    mode,
    dist: fileURLToPath(new URL("./dist", import.meta.url)),
  }).listen(Number(process.env.PORT || 3003), "127.0.0.1", () =>
    console.log(`Week 3 listening on localhost (${mode}).`),
  );
  async function stop() {
    server.close();
    await mongoose.disconnect();
  }
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch {
  console.error(
    "Startup failed. Check model key, memory mode and database settings.",
  );
  process.exitCode = 1;
}
