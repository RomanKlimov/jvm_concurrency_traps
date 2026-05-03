import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import type { CardSide, ScenarioCardData } from "../types/scenario";
import { CardFace } from "./CardFace";

interface ScenarioCardProps {
  completed: boolean;
  onToggleCompleted: () => void;
  scenario: ScenarioCardData;
}

export function ScenarioCard({
  completed,
  onToggleCompleted,
  scenario,
}: ScenarioCardProps) {
  const [side, setSide] = useState<CardSide>("front");
  // Keep each face's story position independent so flipping back restores context.
  const [frontIndex, setFrontIndex] = useState(0);
  const [backIndex, setBackIndex] = useState(0);

  const flip = useCallback(() => {
    setSide((current) => {
      if (current === "front") {
        return "back";
      }

      return "front";
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("button, a, input, textarea, select") ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        flip();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flip]);

  return (
    <div className="relative mx-auto w-full max-w-[760px] pt-2">
      <div className="flip-scene mx-auto h-[690px] w-full sm:h-[680px]">
        <motion.div
          animate={{ rotateY: side === "back" ? 180 : 0 }}
          className="flip-card relative h-full w-full"
          initial={false}
          transition={{ type: "spring", stiffness: 120, damping: 22, mass: 0.8 }}
        >
          <CardFace
            activeIndex={frontIndex}
            completed={completed}
            isActive={side === "front"}
            onFlip={flip}
            onSelectStory={setFrontIndex}
            onToggleCompleted={onToggleCompleted}
            scenarioId={scenario.id}
            side="front"
            stories={scenario.frontStories}
          />

          <CardFace
            activeIndex={backIndex}
            completed={completed}
            isActive={side === "back"}
            onFlip={flip}
            onSelectStory={setBackIndex}
            onToggleCompleted={onToggleCompleted}
            scenarioId={scenario.id}
            side="back"
            stories={scenario.backStories}
          />
        </motion.div>
      </div>
    </div>
  );
}
