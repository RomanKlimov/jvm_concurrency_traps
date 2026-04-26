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
  scrollHint?: string;
}

export function CodePanel({
  code,
  highlightedLines = [],
  language,
  maxHeightClass = "max-h-full",
  showCopy = false,
  scrollHint,
}: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const isPointerInsideRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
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
      setShowScrollHint(Boolean(scrollHint && canScroll && !isAtBottom));
    };

    updateHint();
    element.addEventListener("scroll", updateHint, { passive: true });
    window.addEventListener("resize", updateHint);

    return () => {
      element.removeEventListener("scroll", updateHint);
      window.removeEventListener("resize", updateHint);
    };
  }, [code, scrollHint]);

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
    <div className="relative min-h-0 flex flex-1 flex-col overflow-hidden rounded-[8px] border border-ink-800 bg-[#fff9f7] shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-ink-800 bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-signal-danger" />
          <span className="h-2.5 w-2.5 rounded-full bg-signal-warning" />
          <span className="h-2.5 w-2.5 rounded-full bg-signal-green" />
          <span className="ml-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-300">
            {language}
          </span>
        </div>

        {showCopy && (
          <button
            className="inline-flex items-center gap-2 rounded-[8px] border border-ink-800 bg-white px-3 py-1.5 text-xs font-semibold text-ink-100 transition hover:border-signal-warning/40 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-warning"
            onClick={copyCode}
            type="button"
          >
            {copied ? (
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-signal-green" />
            ) : (
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy all"}
          </button>
        )}
      </div>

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
                  ? "linear-gradient(90deg, rgba(239, 68, 68, 0.13), rgba(249, 115, 22, 0.08))"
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
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#fff9f7] via-[#fff9f7]/92 to-transparent px-4 pb-3 pt-10">
          <div className="ml-auto w-fit rounded-full border border-orange-200 bg-white/95 px-3 py-1 text-xs font-medium text-orange-700 shadow-soft">
            {scrollHint}
          </div>
        </div>
      )}
    </div>
  );
}
