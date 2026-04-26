import { useEffect, useMemo, useState } from "react";
import { AppShell } from "./components/AppShell";
import { ScenarioWorkspace } from "./components/ScenarioWorkspace";
import { sections } from "./data/scenarios";

const DEFAULT_SECTION_ID = "locks-deadlocks";
const DEFAULT_CARD_ID = "classic-java-monitor-deadlock";

export default function App() {
  const [activeSectionId, setActiveSectionId] = useState(DEFAULT_SECTION_ID);
  const [activeCardId, setActiveCardId] = useState(DEFAULT_CARD_ID);
  const [activeSubtopics, setActiveSubtopics] = useState<string[]>([]);

  const activeSection =
    sections.find((section) => section.id === activeSectionId) ?? sections[0];

  const filteredCards = useMemo(() => {
    if (activeSubtopics.length === 0) {
      return activeSection.cards;
    }

    return activeSection.cards.filter((card) =>
      activeSubtopics.every((tag) => card.subtopicTags.includes(tag)),
    );
  }, [activeSection.cards, activeSubtopics]);

  const activeCard =
    filteredCards.find((card) => card.id === activeCardId) ??
    filteredCards[0] ??
    activeSection.cards[0];

  function selectSection(sectionId: string) {
    const nextSection = sections.find((section) => section.id === sectionId);
    if (!nextSection) {
      return;
    }

    setActiveSectionId(sectionId);
    setActiveSubtopics([]);
    setActiveCardId(nextSection.cards[0].id);
  }

  function selectCard(cardId: string) {
    setActiveCardId(cardId);
  }

  function selectSubtopic(tag: string) {
    setActiveSubtopics((current) => {
      const next = current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag];
      const nextCards =
        next.length > 0
          ? activeSection.cards.filter((card) =>
              next.every((item) => card.subtopicTags.includes(item)),
            )
          : activeSection.cards;

      if (nextCards.length > 0) {
        setActiveCardId(nextCards[0].id);
      }

      return next;
    });
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) {
        return;
      }

      const sectionIndex = sections.findIndex(
        (section) => section.id === activeSectionId,
      );

      if ((event.metaKey || event.ctrlKey) && event.key === "ArrowUp") {
        event.preventDefault();
        const previous = sections[Math.max(0, sectionIndex - 1)];
        selectSection(previous.id);
      }

      if ((event.metaKey || event.ctrlKey) && event.key === "ArrowDown") {
        event.preventDefault();
        const next = sections[Math.min(sections.length - 1, sectionIndex + 1)];
        selectSection(next.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSectionId]);

  return (
    <AppShell
      activeSectionId={activeSection.id}
      onSelectSection={selectSection}
      sections={sections}
    >
      <ScenarioWorkspace
        activeCard={activeCard}
        activeSection={activeSection}
        activeSubtopics={activeSubtopics}
        filteredCards={filteredCards}
        onSelectCard={selectCard}
        onSelectSubtopic={selectSubtopic}
      />
    </AppShell>
  );
}
