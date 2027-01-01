import mongoose from "mongoose";
import { createApp } from "../week-3/app.js";
import { FixtureModel, serve } from "./support.js";
mongoose.set("bufferCommands", false);
await mongoose.connect(process.env.TEST_MONGODB_URI);
const http = await serve(
  createApp({ mode: "mongo", model: new FixtureModel() }),
);
process.send({ url: http.url });
process.on("message", async (msg) => {
  if (msg === "stop") {
    await http.close();
    await mongoose.disconnect();
    process.exit(0);
  }
});
