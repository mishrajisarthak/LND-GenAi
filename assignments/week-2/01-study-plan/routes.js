import { Router } from "express";
import { StudyGoal, StudyPlan } from "./models.js";
import { budget, validateGoal } from "./service.js";
import { plannerPrompt } from "./prompt.js";
import {
  required,
  objectId,
  text,
  HttpError,
} from "../../shared/validation.js";
import { dataPrompt, generate } from "../../shared/llm.js";
export function studyRoutes(model, now = () => new Date()) {
  const r = Router();
  r.get("/goals", async (req, res) =>
    res.json(await StudyGoal.find().sort({ createdAt: -1 }).lean()),
  );
  r.post("/goals", async (req, res) =>
    res.status(201).json(await StudyGoal.create(validateGoal(req.body, now()))),
  );
  r.patch("/goals/:id", async (req, res) => {
    const old = await required(StudyGoal, req.params.id);
    const updated = validateGoal(req.body, now());
    // Monotonic version even when two edits occur in the same millisecond.
    const updatedAt = new Date(
      Math.max(now().getTime(), new Date(old.updatedAt).getTime() + 1),
    );
    res.json(
      await StudyGoal.findByIdAndUpdate(
        old._id,
        { $set: { ...updated, updatedAt } },
        { returnDocument: "after", runValidators: true, timestamps: false },
      ),
    );
  });
  r.get("/plans", async (req, res) => {
    const filter = req.query.goalId
      ? { goalId: objectId(req.query.goalId) }
      : {};
    res.json(await StudyPlan.find(filter).sort({ createdAt: -1 }).lean());
  });
  r.post("/plans/preview", async (req, res) => {
    const goal = await required(StudyGoal, req.body.goalId);
    const limits = budget(goal, now());
    const generatedPlan = await generate(
      model,
      dataPrompt(plannerPrompt, {
        ...goal,
        ...limits,
        todayUTC: now().toISOString().slice(0, 10),
      }),
    );
    res.json({
      goalId: String(goal._id),
      ...limits,
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan,
    });
  });
  r.post("/plans/confirm", async (req, res) => {
    const generatedPlan = text(req.body.generatedPlan, "Plan", 50000);
    const version = text(req.body.goalVersion, "Goal version", 30);
    const goal = await required(StudyGoal, req.body.goalId);
    budget(goal, now());
    if (version !== goal.updatedAt.toISOString())
      throw new HttpError(409, "Goal changed. Generate a fresh preview.");
    res
      .status(201)
      .json(
        await StudyPlan.create({
          goalId: goal._id,
          title: `${goal.subject} study plan`.slice(0, 120),
          generatedPlan,
          source: "ai",
        }),
      );
  });
  return r;
}
