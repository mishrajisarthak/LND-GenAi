import { baseApp, finishApp } from "../shared/http.js";
import { studyRoutes } from "./01-study-plan/routes.js";
import { interviewRoutes } from "./02-interview-workspace/routes.js";
import { reviewRoutes } from "./03-project-reviewer/routes.js";
export function createApp({ model, now, dist } = {}) {
  const app = baseApp();
  app.get("/api/health", (req, res) =>
    res.json({ week: 2, mode: "mongodb", localOnly: true }),
  );
  app.use("/api", studyRoutes(model, now));
  app.use("/api", interviewRoutes(model));
  app.use("/api", reviewRoutes(model));
  return finishApp(app, dist);
}
