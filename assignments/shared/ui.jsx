import React, { useState, useId } from "react";
export async function api(
  path,
  body,
  method = body === undefined ? "GET" : "POST",
) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response
    .json()
    .catch(() => ({ error: "Server returned an unreadable response." }));
  if (!response.ok)
    throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function run(action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, notice, setNotice, run };
}
export function Feedback({ action }) {
  return (
    <>
      <div role="alert" className="error">
        {action.error}
      </div>
      <div role="status" className="notice">
        {action.busy ? "Working…" : action.notice}
      </div>
    </>
  );
}
export function Field({ label, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, { id })}
    </div>
  );
}
export function Level({ id, value, onChange }) {
  return (
    <select id={id} value={value} onChange={onChange}>
      {["Beginner", "Intermediate", "Advanced"].map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function Output({ title, children }) {
  return (
    <section className="output">
      <h3>{title}</h3>
      <pre>{children}</pre>
    </section>
  );
}
export function Shell({ week, title, children }) {
  return (
    <div className="shell">
      <header>
        <div className="eyebrow">LND / AI ENGINEERING / WEEK {week}</div>
        <h1>{title}</h1>
        <p>Local classroom workspace · Synthetic data only</p>
      </header>
      {children}
      <footer>
        AI text requires your review. This single-user app has no
        authentication; run it on localhost.
      </footer>
    </div>
  );
}
