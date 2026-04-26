import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import type { CardSide, ScenarioCardData } from "../types/scenario";
import { CardFace } from "./CardFace";

interface ScenarioCardProps {
  scenario: ScenarioCardData;
}

export function ScenarioCard({ scenario }: ScenarioCardProps) {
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
    <div className="relative mx-auto w-full max-w-[760px] pt-2">
      <div className="absolute inset-y-2 left-2 z-20 hidden items-center sm:left-0 sm:flex sm:-translate-x-14">
        <StorySideButton
          disabled={activeIndex === 0}
          label="Previous story"
          onClick={goPrevious}
          side="previous"
        />
      </div>

      <div className="flip-scene mx-auto h-[690px] w-full sm:h-[680px]">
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
            onSelectStory={setFrontIndex}
            scenarioId={scenario.id}
            side="front"
            stories={scenario.frontStories}
          />

          <CardFace
            activeIndex={backIndex}
            isActive={side === "back"}
            onFlip={flip}
            onSelectStory={setBackIndex}
            scenarioId={scenario.id}
            side="back"
            stories={scenario.backStories}
          />
        </motion.div>
      </div>

      <div className="absolute inset-y-2 right-2 z-20 hidden items-center sm:right-0 sm:flex sm:translate-x-14">
        <StorySideButton
          disabled={activeIndex === activeStories.length - 1}
          label="Next story"
          onClick={goNext}
          side="next"
        />
      </div>
    </div>
  );
}

interface StorySideButtonProps {
  disabled: boolean;
  label: string;
  onClick: () => void;
  side: "previous" | "next";
}

function StorySideButton({
  disabled,
  label,
  onClick,
  side,
}: StorySideButtonProps) {
  const Icon = side === "previous" ? ArrowLeft : ArrowRight;

  return (
    <button
      aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white/75 text-stone-600 shadow-soft backdrop-blur transition hover:bg-white hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-25 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}
