import React, { useEffect, useState } from "react";
import {
  api,
  useAction,
  Feedback,
  Field,
  Level,
  Output,
} from "../../shared/ui.jsx";
export default function Interview() {
  const a = useAction();
  const [profiles, setProfiles] = useState([]);
  const [id, setId] = useState("");
  const [role, setRole] = useState("Frontend Developer");
  const [level, setLevel] = useState("Intermediate");
  const [topics, setTopics] = useState("JavaScript, React, browser APIs");
  const [count, setCount] = useState(5);
  const [sets, setSets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [question, setQuestion] = useState("Explain closures");
  const [answer, setAnswer] = useState("");
  useEffect(() => {
    a.run(async () => setProfiles(await api("/profiles")));
  }, []);
  async function history(value) {
    const [s, r] = await Promise.all([
      api(`/profiles/${value}/practice`),
      api(`/profiles/${value}/reviews`),
    ]);
    setSets(s);
    setReviews(r);
  }
  return (
    <>
      <Feedback action={a} />
      <div className="grid">
        <section className="card">
          <h2>Create a practice profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              a.run(async () => {
                const p = await api("/profiles", {
                  role,
                  experienceLevel: level,
                  topics: topics.split(",").map((v) => v.trim()),
                });
                setProfiles(await api("/profiles"));
                setId(p._id);
                setSets([]);
                setReviews([]);
                a.setNotice("Profile saved.");
              });
            }}
          >
            <fieldset disabled={a.busy}>
              <Field label="Target role">
                <input
                  required
                  maxLength="120"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </Field>
              <Field label="Experience level">
                <Level
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                />
              </Field>
              <Field label="Interview topics (comma separated)">
                <input
                  required
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                />
              </Field>
              <button>Create profile</button>
            </fieldset>
          </form>
        </section>
        <div>
          <section className="card">
            <h2>Practice with saved context</h2>
            <fieldset disabled={a.busy}>
              <Field label="Saved profile">
                <select
                  value={id}
                  onChange={(e) => {
                    const v = e.target.value;
                    setId(v);
                    setSets([]);
                    setReviews([]);
                    if (v) a.run(() => history(v));
                  }}
                >
                  <option value="">Choose a profile</option>
                  {profiles.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.role} · {p.experienceLevel}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Number of questions">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </Field>
              <button
                disabled={!id || a.busy}
                onClick={() =>
                  a.run(async () => {
                    await api("/practice/generate", {
                      profileId: id,
                      questionCount: count,
                    });
                    await history(id);
                  })
                }
              >
                Generate questions
              </button>
              {sets.map((s) => (
                <Output key={s._id} title="Saved question set">
                  {s.questionsText}
                </Output>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  a.run(async () => {
                    await api("/practice/review", {
                      profileId: id,
                      question,
                      answer,
                    });
                    await history(id);
                    a.setNotice("Feedback saved.");
                  });
                }}
              >
                <h3>Try an answer</h3>
                <Field label="Practice question">
                  <textarea
                    required
                    maxLength="5000"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />
                </Field>
                <Field label="Your answer">
                  <textarea
                    required
                    maxLength="10000"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                </Field>
                <button disabled={!id || a.busy}>Evaluate answer</button>
              </form>
            </fieldset>
          </section>
          <h2>Feedback history</h2>
          {reviews.length ? (
            reviews.map((r) => (
              <Output
                key={r._id}
                title={r.question}
              >{`Your answer: ${r.answer}\n\n${r.feedback}`}</Output>
            ))
          ) : (
            <p className="muted">Saved evaluations will appear here.</p>
          )}
        </div>
      </div>
    </>
  );
}
