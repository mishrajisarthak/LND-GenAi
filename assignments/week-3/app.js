import { baseApp, finishApp } from "../shared/http.js";
import { conversationId } from "../shared/validation.js";
import { MapMemory } from "./01-memory-tutor/memory.js";
import { tutorService } from "./01-memory-tutor/service.js";
import { MongoMemory } from "./03-persistent-memory/memory.js";
export function createApp({ model, mode = "map", memory, dist } = {}) {
  if (!["map", "mongo"].includes(mode))
    throw new Error("MEMORY_MODE must be map or mongo.");
  const store =
    memory || (mode === "mongo" ? new MongoMemory() : new MapMemory());
  const tutor = tutorService(store, model);
  const app = baseApp();
  app.get("/api/health", (req, res) =>
    res.json({ week: 3, mode, localOnly: true }),
  );
  app.post(["/api/tutor/chat", "/api/ai/chat"], async (req, res) =>
    res.json(await tutor.chat(req.body)),
  );
  if (mode === "map")
    app.delete("/api/tutor/conversations/:id", async (req, res) => {
      await tutor.clear(req.params.id);
      res.status(204).end();
    });
  if (mode === "mongo") {
    app.get("/api/conversations", async (req, res) =>
      res.json(await store.list()),
    );
    app.get("/api/conversations/:id/messages", async (req, res) =>
      res.json(await store.read(conversationId(req.params.id))),
    );
  }
  return finishApp(app, dist);
}
