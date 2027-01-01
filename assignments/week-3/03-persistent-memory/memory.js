import { Conversation, Message } from "./models.js";
import { HttpError } from "../../shared/validation.js";
export class MongoMemory {
  async history(id) {
    const messages = await Message.find({ conversationId: id })
      .sort({ createdAt: 1, _id: 1 })
      .select("role content -_id")
      .lean();
    return messages.map(({ role, content }) => ({ role, content }));
  }
  async append(id, prompt, response) {
    const updatedAt = new Date();
    await Conversation.updateOne(
      { _id: id },
      { $setOnInsert: { title: prompt.slice(0, 100) }, $set: { updatedAt } },
      { upsert: true },
    );
    // Ordered inserts and ObjectID tie-breaker preserve user-before-assistant.
    // These writes are deliberately documented as non-transactional.
    await Message.insertMany(
      [
        { conversationId: id, role: "user", content: prompt },
        { conversationId: id, role: "assistant", content: response },
      ],
      { ordered: true },
    );
  }
  async list() {
    const records = await Conversation.find()
      .sort({ updatedAt: -1, _id: 1 })
      .lean();
    return records.map((r) => ({
      id: r._id,
      title: r.title,
      updatedAt: r.updatedAt,
    }));
  }
  async read(id) {
    if (!(await Conversation.exists({ _id: id })))
      throw new HttpError(404, "Conversation not found.");
    return { conversationId: id, messages: await this.history(id) };
  }
}
