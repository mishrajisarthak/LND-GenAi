import { Router } from "express";
import { InterviewProfile, PracticeSet, AnswerReview } from "./models.js";
import { interviewerPrompt, evaluatorPrompt } from "./prompts.js";
import {
  text,
  topics,
  level,
  required,
  HttpError,
} from "../../shared/validation.js";
import { generate, dataPrompt } from "../../shared/llm.js";
export function interviewRoutes(model) {
  const r = Router();
  r.post("/profiles", async (req, res) =>
    res.status(201).json(
      await InterviewProfile.create({
        role: text(req.body.role, "Role", 120),
        topics: topics(req.body.topics),
        experienceLevel: level(req.body.experienceLevel),
      }),
    ),
  );
  r.get("/profiles", async (req, res) =>
    res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean()),
  );
  r.post("/practice/generate", async (req, res) => {
    const { questionCount } = req.body;
    if (
      !Number.isInteger(questionCount) ||
      questionCount < 1 ||
      questionCount > 10
    )
      throw new HttpError(
        400,
        "Question count must be an integer from 1 to 10.",
      );
    const profile = await required(InterviewProfile, req.body.profileId);
    const questionsText = await generate(
      model,
      dataPrompt(interviewerPrompt, { profile, questionCount }),
    );
    res
      .status(201)
      .json(
        await PracticeSet.create({ profileId: profile._id, questionsText }),
      );
  });
  r.get("/profiles/:id/practice", async (req, res) => {
    const profile = await required(InterviewProfile, req.params.id);
    res.json(
      await PracticeSet.find({ profileId: profile._id })
        .sort({ createdAt: -1 })
        .lean(),
    );
  });
  r.post("/practice/review", async (req, res) => {
    const question = text(req.body.question, "Question", 5000);
    const answer = text(req.body.answer, "Answer", 10000);
    const profile = await required(InterviewProfile, req.body.profileId);
    const feedback = await generate(
      model,
      dataPrompt(evaluatorPrompt, { profile, question, answer }),
    );
    res
      .status(201)
      .json(
        await AnswerReview.create({
          profileId: profile._id,
          question,
          answer,
          feedback,
        }),
      );
  });
  r.get("/profiles/:id/reviews", async (req, res) => {
    const profile = await required(InterviewProfile, req.params.id);
    res.json(
      await AnswerReview.find({ profileId: profile._id })
        .sort({ createdAt: -1 })
        .lean(),
    );
  });
  return r;
}
