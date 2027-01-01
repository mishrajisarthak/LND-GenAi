import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Shell, api, useAction, Feedback, Field } from "../../shared/ui.jsx";
import "../../shared/style.css";
const fresh = () => ({
  id: crypto.randomUUID(),
  title: "New chat",
  messages: [],
});
export function Chat() {
  const [state, setState] = useState(() => {
    const chat = fresh();
    return { active: chat.id, chats: [chat] };
  });
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState(null);
  const [ready, setReady] = useState(false);
  const a = useAction();
  const active = state.chats.find((c) => c.id === state.active);
  async function initialize() {
    setReady(false);
    const health = await api("/health");
    setMode(health.mode);
    if (health.mode === "mongo") {
      const saved = await api("/conversations");
      if (saved.length) {
        const first = await api(`/conversations/${saved[0].id}/messages`);
        setState({
          active: saved[0].id,
          chats: saved.map((c, i) => ({
            ...c,
            messages: i === 0 ? first.messages : [],
            loaded: i === 0,
          })),
        });
      }
    }
    setReady(true);
  }
  useEffect(() => {
    a.run(initialize);
  }, []);
  function newChat() {
    const c = fresh();
    setState((s) => ({ active: c.id, chats: [c, ...s.chats] }));
    setPrompt("");
  }
  async function select(id) {
    await a.run(async () => {
      const chat = state.chats.find((c) => c.id === id);
      let messages = chat.messages;
      if (mode === "mongo" && chat.loaded === false)
        messages = (await api(`/conversations/${id}/messages`)).messages;
      setState((s) => ({
        active: id,
        chats: s.chats.map((c) =>
          c.id === id ? { ...c, messages, loaded: true } : c,
        ),
      }));
      setPrompt("");
    });
  }
  async function send(e) {
    e.preventDefault();
    if (!prompt.trim() || a.busy || !ready) return;
    const id = state.active;
    const question = prompt.trim();
    await a.run(async () => {
      const result = await api("/tutor/chat", {
        conversationId: id,
        prompt: question,
      });
      if (
        result.conversationId !== id ||
        typeof result.response !== "string" ||
        !result.response.trim()
      )
        throw new Error("Server returned an invalid chat reply.");
      setState((s) => ({
        ...s,
        chats: s.chats.map((c) =>
          c.id === id
            ? {
                ...c,
                loaded: true,
                title: c.messages.length ? c.title : question.slice(0, 100),
                messages: [
                  ...c.messages,
                  { role: "user", content: question },
                  { role: "assistant", content: result.response },
                ],
              }
            : c,
        ),
      }));
      setPrompt("");
    });
  }
  return (
    <Shell week="03" title="A little context goes a long way.">
      <p className="muted">
        {mode === "mongo"
          ? "MongoDB memory · Saved chats reopen after refresh and server restart."
          : "RAM memory · Chats disappear from the browser on refresh; server history is lost on restart."}
      </p>
      <Feedback action={a} />
      {!ready && !a.busy && (
        <button onClick={() => a.run(initialize)}>Retry connection</button>
      )}
      <div className="grid">
        <aside className="card">
          <h2>Your conversations</h2>
          <button disabled={a.busy || !ready} onClick={newChat}>
            New Chat
          </button>
          <hr />
          <div className="list">
            {state.chats.map((c) => (
              <button
                className="secondary"
                aria-pressed={c.id === state.active}
                key={c.id}
                disabled={a.busy || !ready}
                onClick={() => select(c.id)}
              >
                {c.title}
              </button>
            ))}
          </div>
        </aside>
        <section className="card">
          <h2>{active.title}</h2>
          <small>Conversation: {active.id}</small>
          <div
            className="chat"
            role="log"
            aria-label="Conversation transcript"
            aria-live="polite"
          >
            {active.messages.length ? (
              active.messages.map((m, i) => (
                <div key={i} className={`bubble ${m.role}`}>
                  <strong>{m.role === "user" ? "You" : "Coding tutor"}</strong>
                  {m.content}
                </div>
              ))
            ) : (
              <p className="muted">
                Start with a coding question or tell the tutor which language
                you are learning.
              </p>
            )}
          </div>
          <form onSubmit={send}>
            <Field label="Your message">
              <textarea
                disabled={a.busy || !ready}
                required
                maxLength="10000"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Explain closures with a small example…"
              />
            </Field>
            <div className="actions">
              <button disabled={a.busy || !ready || !prompt.trim()}>
                {a.busy ? "Please wait…" : "Send message"}
              </button>
              {mode === "map" && (
                <button
                  type="button"
                  className="secondary"
                  disabled={a.busy || !ready}
                  onClick={() =>
                    a.run(async () => {
                      const id = state.active;
                      await api(
                        `/tutor/conversations/${id}`,
                        undefined,
                        "DELETE",
                      );
                      setState((s) => ({
                        ...s,
                        chats: s.chats.map((c) =>
                          c.id === id
                            ? { ...c, messages: [], title: "New chat" }
                            : c,
                        ),
                      }));
                      a.setNotice(
                        "Selected chat cleared in the UI and server memory.",
                      );
                    })
                  }
                >
                  Clear selected chat
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </Shell>
  );
}
createRoot(document.getElementById("root")).render(<Chat />);
