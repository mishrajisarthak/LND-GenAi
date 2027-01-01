import React, { useEffect, useState } from "react";
import {
  api,
  useAction,
  Feedback,
  Field,
  Level,
  Output,
} from "../../shared/ui.jsx";
function seed() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 4);
  return {
    subject: "React",
    topics: "Hooks, Routing, Redux",
    deadline: d.toISOString().slice(0, 10),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
  };
}
export default function Study() {
  const a = useAction();
  const [goals, setGoals] = useState([]);
  const [id, setId] = useState("");
  const [form, setForm] = useState(seed);
  const [preview, setPreview] = useState(null);
  const [plans, setPlans] = useState([]);
  const [editing, setEditing] = useState(false);
  const change = (key) => (e) =>
    setForm({
      ...form,
      [key]: key === "hoursPerDay" ? Number(e.target.value) : e.target.value,
    });
  async function load() {
    const all = await api("/goals");
    setGoals(all);
    return all;
  }
  useEffect(() => {
    a.run(load);
  }, []);
  function select(value) {
    setId(value);
    setPreview(null);
    setPlans([]);
    setEditing(false);
    if (value) a.run(async () => setPlans(await api(`/plans?goalId=${value}`)));
  }
  async function saveGoal(e) {
    e.preventDefault();
    await a.run(async () => {
      const goal = await api(
        editing ? `/goals/${id}` : "/goals",
        { ...form, topics: form.topics.split(",").map((s) => s.trim()) },
        editing ? "PATCH" : "POST",
      );
      await load();
      setId(goal._id);
      setPreview(null);
      setPlans(await api(`/plans?goalId=${goal._id}`));
      setEditing(false);
      a.setNotice("Goal saved. Generate a fresh preview.");
    });
  }
  return (
    <>
      <Feedback action={a} />
      <div className="grid">
        <section className="card">
          <h2>{editing ? "Edit selected goal" : "Create a study goal"}</h2>
          <p className="muted">
            The synthetic example uses an inclusive five-day study window.
          </p>
          <form onSubmit={saveGoal}>
            <fieldset disabled={a.busy}>
              <Field label="Subject">
                <input
                  required
                  maxLength="120"
                  value={form.subject}
                  onChange={change("subject")}
                />
              </Field>
              <Field label="Topics (comma separated)">
                <input
                  required
                  value={form.topics}
                  onChange={change("topics")}
                />
              </Field>
              <Field label="Deadline (UTC)">
                <input
                  required
                  type="date"
                  value={form.deadline}
                  onChange={change("deadline")}
                />
              </Field>
              <Field label="Hours per day">
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="24"
                  value={form.hoursPerDay}
                  onChange={change("hoursPerDay")}
                />
              </Field>
              <Field label="Proficiency">
                <Level
                  value={form.proficiency}
                  onChange={change("proficiency")}
                />
              </Field>
              <div className="actions">
                <button>{editing ? "Save goal changes" : "Create goal"}</button>
                {editing && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditing(false);
                      setForm(seed());
                    }}
                  >
                    Cancel edit
                  </button>
                )}
              </div>
            </fieldset>
          </form>
        </section>
        <div>
          <section className="card">
            <h2>Preview, refine, then save</h2>
            <fieldset disabled={a.busy}>
              <Field label="Saved goal">
                <select value={id} onChange={(e) => select(e.target.value)}>
                  <option value="">Choose a goal</option>
                  {goals.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.subject} · {g.deadline.slice(0, 10)}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="actions">
                <button
                  disabled={!id || a.busy}
                  onClick={() =>
                    a.run(async () => {
                      setPreview(null);
                      setPreview(await api("/plans/preview", { goalId: id }));
                    })
                  }
                >
                  Generate preview
                </button>
                <button
                  className="secondary"
                  disabled={!id || a.busy}
                  onClick={() => {
                    const g = goals.find((g) => g._id === id);
                    setForm({
                      ...g,
                      topics: g.topics.join(", "),
                      deadline: g.deadline.slice(0, 10),
                    });
                    setEditing(true);
                    setPreview(null);
                  }}
                >
                  Edit selected goal
                </button>
              </div>
              {preview && (
                <>
                  <p>
                    <strong>
                      {preview.days} days · {preview.availableHours} hours total
                    </strong>
                  </p>
                  <Field label="Editable AI draft">
                    <textarea
                      style={{ minHeight: 240 }}
                      maxLength="50000"
                      value={preview.generatedPlan}
                      onChange={(e) =>
                        setPreview({
                          ...preview,
                          generatedPlan: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <button
                    disabled={!preview.generatedPlan.trim()}
                    onClick={() =>
                      a.run(async () => {
                        await api("/plans/confirm", preview);
                        setPreview(null);
                        setPlans(await api(`/plans?goalId=${id}`));
                        a.setNotice("Your approved plan is saved.");
                      })
                    }
                  >
                    Confirm and save plan
                  </button>
                  <small>
                    Generating or editing a preview does not save it.
                  </small>
                </>
              )}
            </fieldset>
          </section>
          <h2>Saved plans</h2>
          {plans.length ? (
            plans.map((p) => (
              <Output key={p._id} title={p.title}>
                {p.generatedPlan}
              </Output>
            ))
          ) : (
            <p className="muted">No saved plans for this goal yet.</p>
          )}
        </div>
      </div>
    </>
  );
}
