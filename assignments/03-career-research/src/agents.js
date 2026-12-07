import { createAgent, tool } from 'langchain';

export function loggedTool(assignment, definition, run) {
  return tool(async (input) => {
    console.log(`[tool] ${assignment} ${definition.name} ${JSON.stringify(input)}`);
    return JSON.stringify(await run(input));
  }, definition);
}

export function buildAgent(model, tools, systemPrompt) {
  return createAgent({ model, tools, systemPrompt });
}

export async function invokeAgent(agent, input) {
  const { messages } = await agent.invoke({
    messages: [{ role: 'user', content: JSON.stringify(input) }],
  }, { recursionLimit: 16, signal: AbortSignal.timeout(90_000) });
  const final = messages.at(-1);
  const text = final?.type === 'ai' && !final.tool_calls?.length ? final.text.trim() : '';
  if (!text) throw new Error('No final agent response');
  return { text, messages };
}

export function requireToolEvidence(messages, prefix) {
  if (!messages.some((message) => message.type === 'tool' && message.name?.startsWith(prefix)
    && message.status !== 'error')) {
    throw new Error('No internal tool evidence');
  }
}
