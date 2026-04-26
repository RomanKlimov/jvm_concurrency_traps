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

export interface Scenario {
  id: string;
  title: string;
  runtime: string;
  category: string;
  difficulty: string;
  symptomTags: string[];
  frontStories: ScenarioStory[];
  backStories: ScenarioStory[];
}

export type CardSide = "front" | "back";
