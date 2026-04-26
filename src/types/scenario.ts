export type StoryKind = "code" | "text" | "checklist" | "diagnostics";

export interface ScenarioStory {
  id: string;
  title: string;
  kind: StoryKind;
  content?: string;
  code?: string;
  highlightedLines?: number[];
  bullets?: string[];
  callout?: string;
  note?: string;
  diagnosticSnippet?: string;
}

export interface ScenarioCardData {
  id: string;
  title: string;
  sectionId: string;
  subtopicTags: string[];
  symptomTags: string[];
  isPlaceholder?: boolean;
  frontStories: ScenarioStory[];
  backStories: ScenarioStory[];
}

export interface ScenarioSection {
  id: string;
  title: string;
  tagline: string;
  description?: string;
  cards: ScenarioCardData[];
}

export type CardSide = "front" | "back";
