import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "../utils/cn";

interface CopyButtonProps {
  label: string;
  text: string;
  className?: string;
}

export function CopyButton({ label, text, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copyText() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <button
      aria-label={copied ? "Copied" : label}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-stone-200/70 bg-white/70 text-stone-500 backdrop-blur transition hover:bg-white hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        className,
      )}
      onClick={copyText}
      title={copied ? "Copied" : label}
      type="button"
    >
      {copied ? (
        <Check aria-hidden="true" className="h-4 w-4 text-signal-green" />
      ) : (
        <Copy aria-hidden="true" className="h-4 w-4" />
      )}
    </button>
  );
}
