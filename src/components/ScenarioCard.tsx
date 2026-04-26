import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import type { CardSide, Scenario } from "../types/scenario";
import { CardFace } from "./CardFace";

interface ScenarioCardProps {
  quizMode: boolean;
  scenario: Scenario;
}

export function ScenarioCard({ quizMode, scenario }: ScenarioCardProps) {
  const [side, setSide] = useState<CardSide>("front");
  // Keep each face's story position independent so flipping back restores context.
  const [frontIndex, setFrontIndex] = useState(0);
  const [backIndex, setBackIndex] = useState(0);

  const activeStories =
    side === "front" ? scenario.frontStories : scenario.backStories;
  const activeIndex = side === "front" ? frontIndex : backIndex;
  const setActiveIndex = side === "front" ? setFrontIndex : setBackIndex;

  const goPrevious = useCallback(() => {
    setActiveIndex((current) => Math.max(0, current - 1));
  }, [setActiveIndex]);

  const goNext = useCallback(() => {
    setActiveIndex((current) => Math.min(activeStories.length - 1, current + 1));
  }, [activeStories.length, setActiveIndex]);

  const flip = useCallback(() => {
    setSide((current) => (current === "front" ? "back" : "front"));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrevious();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        flip();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flip, goNext, goPrevious]);

  return (
    <div className="flip-scene mx-auto h-[690px] w-full max-w-[760px] sm:h-[680px]">
      <motion.div
        animate={{ rotateY: side === "back" ? 180 : 0 }}
        className="flip-card relative h-full w-full"
        initial={false}
        transition={{ type: "spring", stiffness: 120, damping: 22, mass: 0.8 }}
      >
        <CardFace
          activeIndex={frontIndex}
          isActive={side === "front"}
          onFlip={flip}
          onNext={() =>
            setFrontIndex((current) =>
              Math.min(scenario.frontStories.length - 1, current + 1),
            )
          }
          onPrevious={() =>
            setFrontIndex((current) => Math.max(0, current - 1))
          }
          onSelectStory={setFrontIndex}
          quizMode={quizMode}
          scenario={scenario}
          side="front"
          stories={scenario.frontStories}
        />

        <CardFace
          activeIndex={backIndex}
          isActive={side === "back"}
          onFlip={flip}
          onNext={() =>
            setBackIndex((current) =>
              Math.min(scenario.backStories.length - 1, current + 1),
            )
          }
          onPrevious={() => setBackIndex((current) => Math.max(0, current - 1))}
          onSelectStory={setBackIndex}
          quizMode={quizMode}
          scenario={scenario}
          side="back"
          stories={scenario.backStories}
        />
      </motion.div>
    </div>
  );
}
