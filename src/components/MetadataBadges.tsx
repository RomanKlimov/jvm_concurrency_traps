import type { ScenarioCardData } from "../types/scenario";

interface MetadataBadgesProps {
  card: ScenarioCardData;
}

export function MetadataBadges({ card }: MetadataBadgesProps) {
  return (
    <div className="flex flex-wrap gap-2 sm:max-w-[470px] sm:justify-end">
      {card.subtopicTags.map((badge) => (
        <span
          key={badge}
          className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-500"
        >
          {badge}
        </span>
      ))}
    </div>
  );
}
