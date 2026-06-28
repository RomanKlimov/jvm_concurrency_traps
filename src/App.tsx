import { useEffect, useMemo, useState } from "react";
import { AboutPage } from "./components/AboutPage";
import { AppShell } from "./components/AppShell";
import { ScenarioWorkspace } from "./components/ScenarioWorkspace";
import { sections } from "./data/scenarios";
import {
  absoluteUrl,
  metaForRoute,
} from "./seo/meta";
import {
  findCard,
  pathForRoute,
  routeFromPath,
  selectionForRoute,
  type AppRoute,
} from "./seo/routes";
import type { SectionProgress } from "./types/scenario";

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

function updateHead(route: AppRoute) {
  const meta = metaForRoute(route);
  const canonicalUrl = absoluteUrl(meta.path);

  document.title = meta.title;
  upsertMeta("name", "description", meta.description);
  upsertMeta("property", "og:title", meta.title);
  upsertMeta("property", "og:description", meta.description);
  upsertMeta("property", "og:url", canonicalUrl);
  upsertMeta("property", "og:type", meta.type);
  upsertMeta("name", "twitter:title", meta.title);
  upsertMeta("name", "twitter:description", meta.description);
  upsertCanonical(canonicalUrl);
}

function upsertMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.content = content;
}

function upsertCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );

  if (!element) {
    element = document.createElement("link");
    element.rel = "canonical";
    document.head.appendChild(element);
  }

  element.href = href;
}

export default function App() {
  const initialRoute = routeFromPath(window.location.pathname);
  const initialSelection = selectionForRoute(initialRoute);
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(initialRoute);
  const [activeSectionId, setActiveSectionId] = useState(
    initialSelection.section.id,
  );
  const [activeCardId, setActiveCardId] = useState(initialSelection.card.id);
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

  function applyRoute(route: AppRoute, historyMode: "push" | "replace" = "push") {
    const selection = selectionForRoute(route);
    const nextPath = pathForRoute(route);

    setCurrentRoute(route);
    setActiveSectionId(selection.section.id);
    setActiveCardId(selection.card.id);
    setActiveSubtopics([]);

    if (window.location.pathname !== nextPath) {
      const method = historyMode === "replace" ? "replaceState" : "pushState";
      window.history[method](null, "", nextPath);
    }
  }

  function navigate(path: string) {
    applyRoute(routeFromPath(path));
  }

  function selectSection(sectionId: string) {
    applyRoute({ kind: "section", sectionId });
  }

  function selectCard(cardId: string) {
    const card = findCard(cardId);

    if (!card) {
      return;
    }

    applyRoute({ kind: "card", cardId });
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
    const next = activeSubtopics.includes(tag)
      ? activeSubtopics.filter((item) => item !== tag)
      : [...activeSubtopics, tag];
    const nextCards =
      next.length > 0
        ? activeSection.cards.filter((card) =>
            next.some((item) => card.subtopicTags.includes(item)),
          )
        : activeSection.cards;

    setActiveSubtopics(next);

    if (nextCards.length > 0) {
      const nextCard = nextCards[0];
      setActiveCardId(nextCard.id);
      setCurrentRoute({ kind: "card", cardId: nextCard.id });
      window.history.replaceState(null, "", pathForRoute({
        kind: "card",
        cardId: nextCard.id,
      }));
    }
  }

  function clearSubtopics() {
    const nextCard = activeSection.cards[0];

    setActiveSubtopics([]);
    setActiveCardId(nextCard.id);
    setCurrentRoute({ kind: "card", cardId: nextCard.id });
    window.history.replaceState(null, "", pathForRoute({
      kind: "card",
      cardId: nextCard.id,
    }));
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
    const handlePopState = () => {
      const route = routeFromPath(window.location.pathname);
      const selection = selectionForRoute(route);

      setCurrentRoute(route);
      setActiveSectionId(selection.section.id);
      setActiveCardId(selection.card.id);
      setActiveSubtopics([]);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    updateHead(currentRoute);
  }, [currentRoute]);

  useEffect(() => {
    window.localStorage.setItem(
      COMPLETED_CARDS_STORAGE_KEY,
      JSON.stringify(completedCardIds),
    );
  }, [completedCardIds]);

  return (
    <AppShell
      activePage={currentRoute.kind === "about" ? "about" : "workspace"}
      activeSectionId={activeSection.id}
      onNavigate={navigate}
      onSelectSection={selectSection}
      sectionProgress={sectionProgress}
      sections={sections}
    >
      {currentRoute.kind === "about" ? (
        <AboutPage />
      ) : (
        <ScenarioWorkspace
          activeCard={activeCard}
          activeSection={activeSection}
          activeSubtopics={activeSubtopics}
          completedCards={completedCards}
          filteredCards={filteredCards}
          onClearSubtopics={clearSubtopics}
          onSelectCard={selectCard}
          onSelectSubtopic={selectSubtopic}
          onToggleCardCompleted={toggleCardCompleted}
        />
      )}
    </AppShell>
  );
}
