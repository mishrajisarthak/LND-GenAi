import { HttpError, text, topics, level } from "../../shared/validation.js";
const DAY = 86400000;
const utcDay = (date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
export function budget(goal, now = new Date()) {
  const days = (utcDay(new Date(goal.deadline)) - utcDay(now)) / DAY + 1;
  if (!Number.isInteger(days) || days < 1 || days > 30)
    throw new HttpError(
      400,
      "Deadline must be today through the next 29 UTC calendar days.",
    );
  if (
    !Number.isFinite(goal.hoursPerDay) ||
    goal.hoursPerDay < 0.5 ||
    goal.hoursPerDay > 24
  )
    throw new HttpError(400, "Study hours must be between 0.5 and 24.");
  return { days, availableHours: days * goal.hoursPerDay };
}
export function validateGoal(body, now) {
  const deadline = text(body.deadline, "Deadline", 10);
  const parsed = new Date(`${deadline}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== deadline
  )
    throw new HttpError(400, "Use a valid YYYY-MM-DD deadline.");
  const goal = {
    subject: text(body.subject, "Subject", 120),
    topics: topics(body.topics),
    deadline: parsed,
    hoursPerDay: body.hoursPerDay,
    proficiency: level(body.proficiency),
  };
  budget(goal, now);
  return goal;
}
