export type StoryKind = "code" | "text" | "checklist" | "diagnostics" | "lab" | "fix";

export interface StoryBadge {
  label: string;
  tone?: "neutral" | "success" | "warning";
}

export interface StoryCommandBlock {
  label?: string;
  commands: string[];
}

export interface ScenarioStory {
  id: string;
  title: string;
  kind: StoryKind;
  content?: string;
  code?: string;
  codeLabel?: string;
  highlightedLines?: number[];
  bullets?: string[];
  callout?: string;
  note?: string;
  badges?: StoryBadge[];
  commands?: StoryCommandBlock[];
  expectedEvidence?: string;
  expectedEvidenceLabel?: string;
  secondaryBullets?: string[];
  secondaryBulletsLabel?: string;
}

export interface ScenarioCardData {
  id: string;
  title: string;
  sectionId: string;
  subtopicTags: string[];
  difficulty?: string;
  runtimeTags?: string[];
  categoryTags?: string[];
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

export interface SectionProgress {
  completed: number;
  remaining: number;
  total: number;
}

export type CardSide = "front" | "back";
