import { sections } from "../data/scenarios";
import type { ScenarioCardData, ScenarioSection } from "../types/scenario";
import {
  ABOUT_PATH,
  HOME_PATH,
  JAVA_CONCURRENCY_PATH,
  cardPath,
  findCard,
  findCardSection,
  findSection,
  pathForRoute,
  routeFromPath,
  sectionPath,
  type AppRoute,
} from "./routes";

export const SITE_NAME = "Thread Traps";
export const DEFAULT_SITE_URL = "https://threadtraps.dev";
export const SITE_TAGLINE =
  "Interactive Java concurrency bug drills for practicing production diagnosis.";

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  type: "website" | "article";
}

export function normalizeSiteUrl(siteUrl = DEFAULT_SITE_URL) {
  return siteUrl.replace(/\/+$/, "");
}

export function absoluteUrl(path: string, siteUrl = DEFAULT_SITE_URL) {
  return `${normalizeSiteUrl(siteUrl)}${path}`;
}

export function truncateDescription(value: string, maxLength = 155) {
  const normalized = value.replace(/\s+/g, " ").trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${sliced.slice(0, Math.max(80, lastSpace))}...`;
}

export function scenarioDescription(card: ScenarioCardData) {
  const symptoms = card.symptomTags.slice(0, 3).join(", ");

  return truncateDescription(
    `${card.title}: practice a Java concurrency bug with symptoms like ${symptoms}. Inspect runnable code, diagnostic evidence, and a safer fix.`,
  );
}

function sectionDescription(section: ScenarioSection) {
  return truncateDescription(
    `${section.title} drills for Java and JVM concurrency debugging. Practice ${section.cards.length} scenarios with symptoms, runnable examples, diagnosis steps, and fixes.`,
  );
}

function cardTitle(card: ScenarioCardData) {
  return `${card.title}: Symptoms, Diagnosis, Fix | ${SITE_NAME}`;
}

function sectionTitle(section: ScenarioSection) {
  return `${section.title} | Java Concurrency Drills | ${SITE_NAME}`;
}

export function metaForRoute(route: AppRoute): PageMeta {
  if (route.kind === "about") {
    return {
      title: `About ${SITE_NAME} | Java Concurrency Bug Drills`,
      description:
        "Roman Klimov explains why he built Thread Traps, how the Java concurrency drill map started, and where the project is going next.",
      path: ABOUT_PATH,
      type: "website",
    };
  }

  if (route.kind === "hub") {
    return {
      title: `Java Concurrency Bug Drills | ${SITE_NAME}`,
      description:
        "Practice Java concurrency bugs through scenario cards covering deadlocks, visibility, atomicity, executors, waiting, cancellation, and contention.",
      path: JAVA_CONCURRENCY_PATH,
      type: "website",
    };
  }

  if (route.kind === "section") {
    const section = findSection(route.sectionId);

    if (section) {
      return {
        title: sectionTitle(section),
        description: sectionDescription(section),
        path: sectionPath(section.id),
        type: "website",
      };
    }
  }

  if (route.kind === "card") {
    const card = findCard(route.cardId);

    if (card) {
      return {
        title: cardTitle(card),
        description: scenarioDescription(card),
        path: cardPath(card.id),
        type: "article",
      };
    }
  }

  return {
    title: `${SITE_NAME} | Java Concurrency Bug Drills`,
    description: SITE_TAGLINE,
    path: HOME_PATH,
    type: "website",
  };
}

export function metaForPath(pathname: string) {
  return metaForRoute(routeFromPath(pathname));
}

export function breadcrumbItems(route: AppRoute) {
  const baseItems = [
    { name: SITE_NAME, path: HOME_PATH },
    { name: "Java Concurrency", path: JAVA_CONCURRENCY_PATH },
  ];

  if (route.kind === "about") {
    return [
      { name: SITE_NAME, path: HOME_PATH },
      { name: "About", path: ABOUT_PATH },
    ];
  }

  if (route.kind === "section") {
    const section = findSection(route.sectionId);
    return section
      ? [...baseItems, { name: section.title, path: sectionPath(section.id) }]
      : baseItems;
  }

  if (route.kind === "card") {
    const card = findCard(route.cardId);
    const section = card ? findCardSection(card) : undefined;

    if (card && section) {
      return [
        ...baseItems,
        { name: section.title, path: sectionPath(section.id) },
        { name: card.title, path: cardPath(card.id) },
      ];
    }
  }

  return route.kind === "home"
    ? [{ name: SITE_NAME, path: HOME_PATH }]
    : baseItems;
}

export function canonicalPathForCurrentRoute(pathname: string) {
  return pathForRoute(routeFromPath(pathname));
}

export function totalScenarioCount() {
  return sections.reduce((count, section) => count + section.cards.length, 0);
}
