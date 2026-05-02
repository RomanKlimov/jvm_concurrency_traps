import { Check, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import java from "react-syntax-highlighter/dist/esm/languages/prism/java";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "../utils/cn";

SyntaxHighlighter.registerLanguage("java", java);

interface CodePanelProps {
  code: string;
  highlightedLines?: number[];
  language: string;
  maxHeightClass?: string;
  showCopy?: boolean;
}

export function CodePanel({
  code,
  highlightedLines = [],
  language,
  maxHeightClass = "max-h-full",
  showCopy = false,
}: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const isPointerInsideRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const touchPointRef = useRef<{ x: number; y: number } | null>(null);
  const highlightedSet = useMemo(
    () => new Set(highlightedLines),
    [highlightedLines],
  );

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    const updateHint = () => {
      const canScroll = element.scrollHeight > element.clientHeight + 8;
      const isAtBottom =
        element.scrollTop + element.clientHeight >= element.scrollHeight - 12;
      setShowScrollHint(canScroll && !isAtBottom);
    };

    updateHint();
    element.addEventListener("scroll", updateHint, { passive: true });
    window.addEventListener("resize", updateHint);

    return () => {
      element.removeEventListener("scroll", updateHint);
      window.removeEventListener("resize", updateHint);
    };
  }, [code]);

  useEffect(() => {
    const handleWindowWheel = (event: WheelEvent) => {
      if (!isPointerInsideRef.current) {
        return;
      }

      if (scrollCodeBy(event.deltaX, event.deltaY)) {
        event.preventDefault();
      }
    };

    window.addEventListener("wheel", handleWindowWheel, {
      capture: true,
      passive: false,
    });

    return () => {
      window.removeEventListener("wheel", handleWindowWheel, { capture: true });
    };
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touchPointRef.current = null;
        return;
      }

      const touch = event.touches[0];
      touchPointRef.current = {
        x: touch.clientX,
        y: touch.clientY,
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const previousPoint = touchPointRef.current;
      if (!previousPoint || event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      const nextPoint = {
        x: touch.clientX,
        y: touch.clientY,
      };
      const deltaX = previousPoint.x - nextPoint.x;
      const deltaY = previousPoint.y - nextPoint.y;

      if (scrollCodeBy(deltaX, deltaY)) {
        event.preventDefault();
      }

      touchPointRef.current = nextPoint;
    };

    const handleTouchEnd = () => {
      touchPointRef.current = null;
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, { passive: false });
    element.addEventListener("touchend", handleTouchEnd);
    element.addEventListener("touchcancel", handleTouchEnd);

    return () => {
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, []);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  function scrollCodeBy(deltaX: number, deltaY: number) {
    const element = scrollRef.current;
    if (!element) {
      return false;
    }

    const maxScrollTop = element.scrollHeight - element.clientHeight;
    const maxScrollLeft = element.scrollWidth - element.clientWidth;
    const canScrollDown = deltaY > 0 && element.scrollTop < maxScrollTop;
    const canScrollUp = deltaY < 0 && element.scrollTop > 0;
    const canScrollRight = deltaX > 0 && element.scrollLeft < maxScrollLeft;
    const canScrollLeft = deltaX < 0 && element.scrollLeft > 0;

    if (canScrollDown || canScrollUp || canScrollRight || canScrollLeft) {
      element.scrollTop += deltaY;
      element.scrollLeft += deltaX;
      return true;
    }

    return false;
  }

  return (
    <div className="relative min-h-0 flex flex-1 flex-col overflow-hidden rounded-[8px] border border-stone-200 bg-stone-50 shadow-soft">
      {showCopy && (
        <button
          aria-label={copied ? "Copied" : "Copy all code"}
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-stone-200/60 bg-stone-50/45 text-stone-400 opacity-55 backdrop-blur transition hover:bg-stone-50/90 hover:text-stone-700 hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          onClick={copyCode}
          type="button"
        >
          {copied ? (
            <Check aria-hidden="true" className="h-4 w-4 text-signal-green" />
          ) : (
            <Copy aria-hidden="true" className="h-4 w-4" />
          )}
        </button>
      )}

      <div
        aria-label={`${language} code snippet`}
        className={cn(
          "scrollbar-subtle min-h-0 overflow-auto overscroll-contain outline-none",
          maxHeightClass,
        )}
        onPointerEnter={() => {
          isPointerInsideRef.current = true;
        }}
        onPointerLeave={() => {
          isPointerInsideRef.current = false;
        }}
        ref={scrollRef}
        tabIndex={0}
      >
        <SyntaxHighlighter
          codeTagProps={{
            style: {
              fontFamily: "inherit",
              fontSize: "0.8rem",
              lineHeight: "1.55",
            },
          }}
          customStyle={{
            background: "transparent",
            margin: 0,
            padding: "1rem 0",
            minWidth: "max-content",
          }}
          language={language}
          lineNumberStyle={{
            color: "rgba(102, 112, 133, 0.52)",
            minWidth: "2.5em",
            paddingRight: "1em",
            textAlign: "right",
          }}
          showLineNumbers
          style={oneLight}
          wrapLines
          lineProps={(lineNumber) => {
            const highlighted = highlightedSet.has(lineNumber);
            return {
              style: {
                display: "block",
                background: highlighted
                  ? "linear-gradient(90deg, rgba(220, 38, 38, 0.1), rgba(120, 113, 108, 0.07))"
                  : "transparent",
                borderLeft: highlighted
                  ? "3px solid rgba(239, 68, 68, 0.78)"
                  : "3px solid transparent",
                paddingRight: "1rem",
              },
            };
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>

      {showScrollHint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-stone-50 via-stone-50/90 to-transparent" />
      )}
    </div>
  );
}
