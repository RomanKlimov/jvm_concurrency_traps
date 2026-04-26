import type { Scenario } from "../types/scenario";

interface MetadataBadgesProps {
  scenario: Scenario;
}

export function MetadataBadges({ scenario }: MetadataBadgesProps) {
  const badges = [
    scenario.runtime,
    scenario.category,
    scenario.difficulty,
    ...scenario.symptomTags.map((tag) => `Symptom: ${tag}`),
  ];

  return (
    <div className="flex flex-wrap gap-2 sm:max-w-[390px] sm:justify-end">
      {badges.map((badge) => (
        <span
          key={badge}
          className="rounded-full border border-ink-800 bg-white px-2.5 py-1 text-xs font-medium text-ink-200 shadow-soft"
        >
          {badge}
        </span>
      ))}
    </div>
  );
}
