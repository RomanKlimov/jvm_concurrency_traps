import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  FileTerminal,
  TerminalSquare,
} from "lucide-react";
import type { ReactNode } from "react";
import type { StoryBadge, StoryCommandBlock } from "../types/scenario";
import { cn } from "../utils/cn";
import { CopyButton } from "./CopyButton";

interface BadgeProps {
  badge: StoryBadge;
}

export function Badge({ badge }: BadgeProps) {
  return (
    <span
      className={cn(
        "ui-badge",
        badge.tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : badge.tone === "warning"
            ? "border-stone-300 bg-stone-100 text-stone-700"
            : "border-stone-200 bg-stone-50 text-stone-600",
      )}
    >
      {badge.label}
    </span>
  );
}

interface CalloutProps {
  children: ReactNode;
  label?: string;
}

export function Callout({ children, label = "Key signal" }: CalloutProps) {
  return (
    <div className="ui-body-sm rounded-[8px] border border-stone-200 bg-stone-50 p-4 text-stone-800">
      <div className="ui-panel-title mb-2 flex items-center gap-2 text-stone-800">
        <AlertTriangle aria-hidden="true" className="h-4 w-4" />
        {label}
      </div>
      {children}
    </div>
  );
}

interface BulletListProps {
  bullets: string[];
  checked?: boolean;
}

export function BulletList({ bullets, checked = false }: BulletListProps) {
  const Icon = checked ? CheckCircle2 : CircleDot;

  return (
    <ul className="space-y-3">
      {bullets.map((bullet) => (
        <li className="ui-body-sm flex gap-3" key={bullet}>
          <Icon
            aria-hidden="true"
            className={cn(
              "shrink-0",
              checked
                ? "mt-0.5 h-5 w-5 text-signal-green"
                : "mt-1 h-4 w-4 text-stone-500",
            )}
          />
          <span>{bullet}</span>
        </li>
      ))}
    </ul>
  );
}

interface CommandsBlockProps {
  block: StoryCommandBlock;
}

export function CommandsBlock({ block }: CommandsBlockProps) {
  const commandText = block.commands.join("\n");

  return (
    <div className="overflow-hidden rounded-[8px] border border-stone-200 bg-stone-50 shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-white/70 px-3 py-2">
        <div className="ui-caption flex min-w-0 items-center gap-2">
          <TerminalSquare aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-500" />
          <span className="truncate">{block.label ?? "Commands"}</span>
        </div>
        <CopyButton
          label={`Copy ${block.label ?? "commands"}`}
          text={commandText}
        />
      </div>
      <pre className="ui-code-snippet">
        <code>{commandText}</code>
      </pre>
    </div>
  );
}

interface EvidenceBlockProps {
  evidence: string;
  label?: string;
}

export function EvidenceBlock({
  evidence,
  label = "Expected evidence",
}: EvidenceBlockProps) {
  return (
    <div className="overflow-hidden rounded-[8px] border border-stone-200 bg-white shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-3 py-2">
        <div className="ui-caption flex min-w-0 items-center gap-2">
          <FileTerminal aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </div>
        <CopyButton label={`Copy ${label}`} text={evidence} />
      </div>
      <pre className="ui-code-snippet">
        <code>{evidence}</code>
      </pre>
    </div>
  );
}
