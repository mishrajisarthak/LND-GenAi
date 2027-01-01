import { generate } from "../../shared/llm.js";
import { conversationId, text, HttpError } from "../../shared/validation.js";
import { tutorPrompt } from "./prompt.js";
export function tutorService(memory, model) {
  const busy = new Set();
  return {
    async chat(body) {
      const id = conversationId(body.conversationId);
      const prompt = text(body.prompt, "Prompt", 10000);
      if (busy.has(id))
        throw new HttpError(
          409,
          "This conversation has a pending turn. Retry after it completes.",
        );
      busy.add(id);
      try {
        const history = await memory.history(id);
        const messages = [
          ["system", tutorPrompt],
          ...history.map((m) => [
            m.role === "user" ? "human" : "ai",
            m.content,
          ]),
          ["human", prompt],
        ];
        const response = await generate(model, messages);
        await memory.append(id, prompt, response);
        return { conversationId: id, response };
      } finally {
        busy.delete(id);
      }
    },
    async clear(value) {
      const id = conversationId(value);
      if (busy.has(id))
        throw new HttpError(409, "Wait for the pending turn before clearing.");
      await memory.clear(id);
    },
  };
}
