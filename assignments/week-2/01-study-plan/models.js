import mongoose from "mongoose";
const { Schema } = mongoose;
const goal = new Schema(
  {
    subject: { type: String, required: true, maxlength: 120 },
    topics: { type: [String], required: true },
    deadline: { type: Date, required: true },
    hoursPerDay: { type: Number, required: true, min: 0.5, max: 24 },
    proficiency: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      required: true,
    },
    status: { type: String, enum: ["active", "completed"], default: "active" },
  },
  { timestamps: true },
);
const plan = new Schema(
  {
    goalId: { type: Schema.Types.ObjectId, ref: "StudyGoal", required: true },
    title: { type: String, required: true, maxlength: 120 },
    generatedPlan: { type: String, required: true, maxlength: 50000 },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    tasks: [
      {
        title: { type: String, maxlength: 500 },
        completed: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true },
);
export const StudyGoal = mongoose.model("StudyGoal", goal);
export const StudyPlan = mongoose.model("StudyPlan", plan);
