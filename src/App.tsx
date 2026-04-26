import { AppShell } from "./components/AppShell";
import { ScenarioCard } from "./components/ScenarioCard";
import { scenarios } from "./data/scenarios";
import { useState } from "react";

export default function App() {
  const activeScenario = scenarios[0];
  const [quizMode, setQuizMode] = useState(false);

  return (
    <AppShell
      onQuizModeChange={setQuizMode}
      quizMode={quizMode}
      scenario={activeScenario}
    >
      <ScenarioCard quizMode={quizMode} scenario={activeScenario} />
    </AppShell>
  );
}
