import { Router } from "express";
import { Rubric, Submission, Review } from "./models.js";
import { reviewerPrompt } from "./prompt.js";
import {
  text,
  required,
  objectId,
  HttpError,
} from "../../shared/validation.js";
import { generate, dataPrompt } from "../../shared/llm.js";
export function reviewRoutes(model) {
  const r = Router();
  r.get("/rubrics", async (req, res) =>
    res.json(await Rubric.find().sort({ createdAt: -1 }).lean()),
  );
  r.post("/rubrics", async (req, res) => {
    if (
      !Array.isArray(req.body.criteria) ||
      req.body.criteria.length < 1 ||
      req.body.criteria.length > 20
    )
      throw new HttpError(400, "Provide 1–20 criteria.");
    const criteria = req.body.criteria.map((c) => ({
      name: text(c?.name, "Criterion name", 120),
      description: text(c?.description, "Criterion description", 2000),
    }));
    res
      .status(201)
      .json(
        await Rubric.create({
          title: text(req.body.title, "Rubric title", 120),
          criteria,
          assignmentInstructions: text(
            req.body.assignmentInstructions,
            "Assignment instructions",
            10000,
          ),
        }),
      );
  });
  r.post("/submissions", async (req, res) => {
    const projectName = text(req.body.projectName, "Project name", 120);
    const summary = text(req.body.summary, "Summary", 10000);
    const codeExcerpt = req.body.codeExcerpt ?? "";
    if (typeof codeExcerpt !== "string" || codeExcerpt.length > 20000)
      throw new HttpError(
        400,
        "Code excerpt must be text of at most 20000 characters.",
      );
    const rubric = await required(Rubric, req.body.rubricId);
    res
      .status(201)
      .json(
        await Submission.create({
          rubricId: rubric._id,
          projectName,
          summary,
          codeExcerpt,
        }),
      );
  });
  r.get("/submissions", async (req, res) =>
    res.json(await Submission.find().sort({ createdAt: -1 }).lean()),
  );
  r.post("/submissions/:id/reviews", async (req, res) => {
    const submission = await required(Submission, req.params.id);
    const rubric = await required(Rubric, String(submission.rubricId));
    const draftFeedback = await generate(
      model,
      dataPrompt(reviewerPrompt, { rubric, submission }),
    );
    res
      .status(201)
      .json(
        await Review.create({ submissionId: submission._id, draftFeedback }),
      );
  });
  r.get("/submissions/:id/reviews", async (req, res) => {
    const submission = await required(Submission, req.params.id);
    res.json(
      await Review.find({ submissionId: submission._id })
        .sort({ createdAt: -1 })
        .lean(),
    );
  });
  r.patch("/reviews/:id/approve", async (req, res) => {
    const finalFeedback = text(req.body.finalFeedback, "Final feedback", 50000);
    const review = await required(Review, req.params.id);
    if (review.status !== "draft")
      throw new HttpError(409, "Review is already approved.");
    // Mark the parent first so a failed parent write cannot release an approved review.
    // On a later write failure the parent may be reviewed with a draft; retry repairs it.
    const parent = await Submission.updateOne(
      { _id: review.submissionId },
      { $set: { status: "reviewed" } },
    );
    if (!parent.matchedCount)
      throw new HttpError(404, "Submission no longer exists.");
    const approved = await Review.findOneAndUpdate(
      { _id: objectId(req.params.id), status: "draft" },
      { $set: { finalFeedback, status: "approved" } },
      { returnDocument: "after", runValidators: true },
    );
    if (!approved) throw new HttpError(409, "Review is already approved.");
    res.json(approved);
  });
  return r;
}
