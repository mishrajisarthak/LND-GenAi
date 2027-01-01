import mongoose from "mongoose";
const { Schema } = mongoose;
export const Conversation = mongoose.model(
  "Conversation",
  new Schema(
    {
      _id: { type: String, required: true },
      title: { type: String, required: true, maxlength: 100 },
    },
    { timestamps: true },
  ),
);
const message = new Schema(
  {
    conversationId: { type: String, ref: "Conversation", required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 50000 },
  },
  { timestamps: true },
);
message.index({ conversationId: 1, createdAt: 1, _id: 1 });
export const Message = mongoose.model("Message", message);
