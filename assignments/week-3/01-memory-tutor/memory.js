// Three independently evaluable stages. ArrayMemory is intentionally unsafe,
// used only by the synthetic demonstration script; never mounted in the app.
export class StatelessMemory {
  async history() {
    return [];
  }
  async append() {}
}
export class ArrayMemory {
  messages = [];
  async history() {
    return this.messages.map((m) => ({ ...m }));
  }
  async append(id, prompt, response) {
    this.messages.push(
      { role: "user", content: prompt },
      { role: "assistant", content: response },
    );
  }
}
export class MapMemory {
  conversations = new Map();
  async history(id) {
    return (this.conversations.get(id)?.messages || []).map((m) => ({ ...m }));
  }
  async append(id, prompt, response) {
    const old = this.conversations.get(id);
    this.conversations.set(id, {
      title: old?.title || prompt.slice(0, 100),
      updatedAt: new Date(),
      messages: [
        ...(old?.messages || []),
        { role: "user", content: prompt },
        { role: "assistant", content: response },
      ],
    });
  }
  async clear(id) {
    this.conversations.delete(id);
  }
}
