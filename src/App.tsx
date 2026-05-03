import { useEffect, useMemo, useState } from "react";
import { AppShell } from "./components/AppShell";
import { ScenarioWorkspace } from "./components/ScenarioWorkspace";
import { sections } from "./data/scenarios";
import type { SectionProgress } from "./types/scenario";

const DEFAULT_SECTION = sections[0];
const DEFAULT_CARD = DEFAULT_SECTION.cards[0];
const COMPLETED_CARDS_STORAGE_KEY = "thread-traps.completed-card-ids";
const validCardIds = new Set(
  sections.flatMap((section) => section.cards.map((card) => card.id)),
);

function readStoredCompletedCards() {
  try {
    const rawValue = window.localStorage.getItem(COMPLETED_CARDS_STORAGE_KEY);
    if (!rawValue) {
      return [];
    }

    const parsedValue: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsedValue)) {
      return [];
    }

    return parsedValue.filter(
      (cardId): cardId is string =>
        typeof cardId === "string" && validCardIds.has(cardId),
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [activeSectionId, setActiveSectionId] = useState(DEFAULT_SECTION.id);
  const [activeCardId, setActiveCardId] = useState(DEFAULT_CARD.id);
  const [activeSubtopics, setActiveSubtopics] = useState<string[]>([]);
  const [completedCardIds, setCompletedCardIds] = useState<string[]>(
    readStoredCompletedCards,
  );

  const activeSection =
    sections.find((section) => section.id === activeSectionId) ?? sections[0];
  const completedCards = useMemo(
    () => new Set(completedCardIds),
    [completedCardIds],
  );
  const sectionProgress = useMemo<Record<string, SectionProgress>>(
    () =>
      Object.fromEntries(
        sections.map((section) => {
          const completed = section.cards.filter((card) =>
            completedCards.has(card.id),
          ).length;

          return [
            section.id,
            {
              completed,
              remaining: section.cards.length - completed,
              total: section.cards.length,
            },
          ];
        }),
      ),
    [completedCards],
  );

  const filteredCards = useMemo(() => {
    if (activeSubtopics.length === 0) {
      return activeSection.cards;
    }

    return activeSection.cards.filter((card) =>
      activeSubtopics.some((tag) => card.subtopicTags.includes(tag)),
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

  function toggleCardCompleted(cardId: string) {
    setCompletedCardIds((current) => {
      if (current.includes(cardId)) {
        return current.filter((item) => item !== cardId);
      }

      return [...current, cardId];
    });
  }

  function selectSubtopic(tag: string) {
    setActiveSubtopics((current) => {
      const next = current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag];
      const nextCards =
        next.length > 0
          ? activeSection.cards.filter((card) =>
              next.some((item) => card.subtopicTags.includes(item)),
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

  useEffect(() => {
    window.localStorage.setItem(
      COMPLETED_CARDS_STORAGE_KEY,
      JSON.stringify(completedCardIds),
    );
  }, [completedCardIds]);

  return (
    <AppShell
      activeSectionId={activeSection.id}
      onSelectSection={selectSection}
      sectionProgress={sectionProgress}
      sections={sections}
    >
      <ScenarioWorkspace
        activeCard={activeCard}
        activeSection={activeSection}
        activeSubtopics={activeSubtopics}
        completedCards={completedCards}
        filteredCards={filteredCards}
        onSelectCard={selectCard}
        onSelectSubtopic={selectSubtopic}
        onToggleCardCompleted={toggleCardCompleted}
      />
    </AppShell>
  );
}
