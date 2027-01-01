import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/ui.jsx";
import "../../shared/style.css";
import Study from "../01-study-plan/View.jsx";
import Interview from "../02-interview-workspace/View.jsx";
import Reviewer from "../03-project-reviewer/View.jsx";
function App() {
  const [tab, setTab] = useState(0);
  const views = [Study, Interview, Reviewer];
  const View = views[tab];
  return (
    <Shell week="02" title="Build your next learning step.">
      <nav aria-label="Assignment">
        {[
          "01 · Study plans",
          "02 · Interview practice",
          "03 · Project reviews",
        ].map((name, i) => (
          <button
            className="secondary"
            key={name}
            aria-pressed={tab === i}
            onClick={() => setTab(i)}
          >
            {name}
          </button>
        ))}
      </nav>
      <View key={tab} />
    </Shell>
  );
}
createRoot(document.getElementById("root")).render(<App />);
