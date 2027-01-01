import React, { useEffect, useState } from "react";
import { api, useAction, Feedback, Field, Output } from "../../shared/ui.jsx";
const initialCriteria = [
  "Functionality",
  "Validation",
  "Error handling",
  "Code organization",
].map((name) => ({
  name,
  description: `Assess ${name.toLowerCase()} using only supplied evidence.`,
}));
export default function Reviewer() {
  const a = useAction();
  const [rubrics, setRubrics] = useState([]);
  const [rubricId, setRubricId] = useState("");
  const [title, setTitle] = useState("Synthetic API assignment");
  const [instructions, setInstructions] = useState(
    "Implement a validated API with clear error handling.",
  );
  const [criteria, setCriteria] = useState(initialCriteria);
  const [submissions, setSubmissions] = useState([]);
  const [selected, setSelected] = useState("");
  const [reviews, setReviews] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [name, setName] = useState("Synthetic task API");
  const [summary, setSummary] = useState("");
  const [code, setCode] = useState("");
  async function load() {
    const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
    setRubrics(r);
    setSubmissions(s);
  }
  async function loadReviews(id) {
    const r = await api(`/submissions/${id}/reviews`);
    setReviews(r);
    setDrafts(
      Object.fromEntries(
        r.map((x) => [x._id, x.finalFeedback || x.draftFeedback]),
      ),
    );
  }
  useEffect(() => {
    a.run(load);
  }, []);
  return (
    <>
      <Feedback action={a} />
      <div className="grid">
        <div>
          <section className="card">
            <h2>Define the rubric</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                a.run(async () => {
                  const r = await api("/rubrics", {
                    title,
                    assignmentInstructions: instructions,
                    criteria,
                  });
                  await load();
                  setRubricId(r._id);
                  a.setNotice("Rubric saved.");
                });
              }}
            >
              <fieldset disabled={a.busy}>
                <Field label="Rubric title">
                  <input
                    required
                    maxLength="120"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </Field>
                <Field label="Assignment instructions">
                  <textarea
                    required
                    maxLength="10000"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </Field>
                {criteria.map((c, i) => (
                  <div key={i} className="criteria">
                    <Field label={`Criterion ${i + 1} name`}>
                      <input
                        required
                        maxLength="120"
                        value={c.name}
                        onChange={(e) =>
                          setCriteria(
                            criteria.map((v, j) =>
                              j === i ? { ...v, name: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label={`Criterion ${i + 1} description`}>
                      <textarea
                        required
                        maxLength="2000"
                        value={c.description}
                        onChange={(e) =>
                          setCriteria(
                            criteria.map((v, j) =>
                              j === i
                                ? { ...v, description: e.target.value }
                                : v,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                ))}
                <button>Save rubric</button>
              </fieldset>
            </form>
          </section>
        </div>
        <div>
          <section className="card">
            <h2>Add supplied evidence</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                a.run(async () => {
                  const s = await api("/submissions", {
                    rubricId,
                    projectName: name,
                    summary,
                    codeExcerpt: code,
                  });
                  await load();
                  setSelected(s._id);
                  setReviews([]);
                  a.setNotice("Synthetic submission saved.");
                });
              }}
            >
              <fieldset disabled={a.busy}>
                <Field label="Saved rubric">
                  <select
                    required
                    value={rubricId}
                    onChange={(e) => setRubricId(e.target.value)}
                  >
                    <option value="">Choose rubric</option>
                    {rubrics.map((r) => (
                      <option value={r._id} key={r._id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Project name">
                  <input
                    required
                    maxLength="120"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field label="Synthetic submission summary">
                  <textarea
                    required
                    maxLength="10000"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </Field>
                <Field label="Code excerpt (optional)">
                  <textarea
                    maxLength="20000"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </Field>
                <button>Save submission</button>
              </fieldset>
            </form>
          </section>
          <section className="card">
            <h2>Review and approve</h2>
            <fieldset disabled={a.busy}>
              <Field label="Saved submission">
                <select
                  value={selected}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelected(id);
                    setReviews([]);
                    if (id) a.run(() => loadReviews(id));
                  }}
                >
                  <option value="">Choose submission</option>
                  {submissions.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.projectName} · {s.status}
                    </option>
                  ))}
                </select>
              </Field>
              <button
                disabled={!selected || a.busy}
                onClick={() =>
                  a.run(async () => {
                    await api(`/submissions/${selected}/reviews`, {});
                    await loadReviews(selected);
                  })
                }
              >
                Generate draft review
              </button>
              {reviews.map((r) => (
                <section key={r._id} className="output">
                  <h3>
                    Review <span className="badge">{r.status}</span>
                  </h3>
                  <Output title="Original AI draft">{r.draftFeedback}</Output>
                  {r.status === "approved" ? (
                    <Output title="Instructor-approved feedback">
                      {r.finalFeedback}
                    </Output>
                  ) : (
                    <>
                      <Field label="Edit final feedback">
                        <textarea
                          style={{ minHeight: 180 }}
                          maxLength="50000"
                          value={drafts[r._id] || ""}
                          onChange={(e) =>
                            setDrafts({ ...drafts, [r._id]: e.target.value })
                          }
                        />
                      </Field>
                      <button
                        disabled={!drafts[r._id]?.trim()}
                        onClick={() =>
                          a.run(async () => {
                            await api(
                              `/reviews/${r._id}/approve`,
                              { finalFeedback: drafts[r._id] },
                              "PATCH",
                            );
                            await loadReviews(selected);
                            await load();
                            a.setNotice(
                              "Instructor-approved feedback saved separately from the draft.",
                            );
                          })
                        }
                      >
                        Approve feedback
                      </button>
                    </>
                  )}
                </section>
              ))}
            </fieldset>
            <p className="muted">
              Drafts stay drafts until you approve. The model sees only the
              evidence entered here.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
