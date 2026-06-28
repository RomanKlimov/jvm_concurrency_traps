import { sections } from "../data/scenarios";
import type { ScenarioCardData, ScenarioSection } from "../types/scenario";

export const HOME_PATH = "/";
export const ABOUT_PATH = "/about/";
export const JAVA_CONCURRENCY_PATH = "/java-concurrency/";

export type AppRoute =
  | { kind: "home" }
  | { kind: "about" }
  | { kind: "hub" }
  | { kind: "section"; sectionId: string }
  | { kind: "card"; cardId: string };

export const allCards = sections.flatMap((section) => section.cards);

export function sectionPath(sectionId: string) {
  return `${JAVA_CONCURRENCY_PATH}${sectionId}/`;
}

export function cardPath(cardId: string) {
  return `${JAVA_CONCURRENCY_PATH}${cardId}/`;
}

export function normalizePath(pathname: string) {
  const [pathWithoutHash] = pathname.split("#");
  const [pathWithoutSearch] = pathWithoutHash.split("?");
  const path = pathWithoutSearch.startsWith("/")
    ? pathWithoutSearch
    : `/${pathWithoutSearch}`;

  if (path === "/") {
    return HOME_PATH;
  }

  return path.endsWith("/") ? path : `${path}/`;
}

export function findSection(sectionId: string) {
  return sections.find((section) => section.id === sectionId);
}

export function findCard(cardId: string) {
  return allCards.find((card) => card.id === cardId);
}

export function findCardSection(card: ScenarioCardData) {
  return sections.find((section) => section.id === card.sectionId);
}

export function routeFromPath(pathname: string): AppRoute {
  const path = normalizePath(pathname);

  if (path === ABOUT_PATH) {
    return { kind: "about" };
  }

  if (path === JAVA_CONCURRENCY_PATH) {
    return { kind: "hub" };
  }

  if (path.startsWith(JAVA_CONCURRENCY_PATH)) {
    const slug = path.slice(JAVA_CONCURRENCY_PATH.length, -1);
    const section = findSection(slug);
    const card = findCard(slug);

    if (section) {
      return { kind: "section", sectionId: section.id };
    }

    if (card) {
      return { kind: "card", cardId: card.id };
    }
  }

  return { kind: "home" };
}

export function pathForRoute(route: AppRoute) {
  if (route.kind === "about") {
    return ABOUT_PATH;
  }

  if (route.kind === "hub") {
    return JAVA_CONCURRENCY_PATH;
  }

  if (route.kind === "section") {
    return sectionPath(route.sectionId);
  }

  if (route.kind === "card") {
    return cardPath(route.cardId);
  }

  return HOME_PATH;
}

export function selectionForRoute(route: AppRoute): {
  section: ScenarioSection;
  card: ScenarioCardData;
} {
  if (route.kind === "card") {
    const card = findCard(route.cardId);
    const section = card ? findCardSection(card) : undefined;

    if (card && section) {
      return { card, section };
    }
  }

  if (route.kind === "section") {
    const section = findSection(route.sectionId);

    if (section) {
      return { card: section.cards[0], section };
    }
  }

  return { card: sections[0].cards[0], section: sections[0] };
}
