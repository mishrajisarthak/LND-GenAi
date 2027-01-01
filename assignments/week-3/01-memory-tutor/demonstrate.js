import { StatelessMemory, ArrayMemory, MapMemory } from "./memory.js";
import { tutorService } from "./service.js";
const output = [];
for (const [stage, Memory] of [
  ["stateless", StatelessMemory],
  ["shared-array", ArrayMemory],
  ["isolated-map", MapMemory],
]) {
  const calls = [];
  const model = {
    async invoke(messages) {
      calls.push(structuredClone(messages));
      return {
        content: "Synthetic fixture response, not a Gemini invocation.",
      };
    },
  };
  const service = tutorService(new Memory(), model);
  await service.chat({
    conversationId: "A",
    prompt: "My preferred language is JavaScript.",
  });
  await service.chat({
    conversationId: "B",
    prompt: "What is my preferred language?",
  });
  output.push({
    stage,
    modelInputs: calls,
    explanation:
      stage === "shared-array"
        ? "B receives A history: unsafe shared array."
        : stage === "stateless"
          ? "No prior messages are supplied."
          : "B receives no A history; Map isolates IDs.",
  });
}
console.log(
  JSON.stringify(
    { synthetic: true, provider: "fixture", stages: output },
    null,
    2,
  ),
);
