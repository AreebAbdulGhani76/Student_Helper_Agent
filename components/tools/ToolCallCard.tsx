"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ToolCallItem } from "@/types/chat";

interface ToolMeta {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeBg: string;
  iconColor: string;
  borderAccent: string;
}

const TOOL_META: Record<string, ToolMeta> = {
  course_schedule: {
    label: "course_schedule",
    icon: Calendar,
    badgeBg: "bg-blue-500/15",
    iconColor: "text-blue-400",
    borderAccent: "border-blue-500/25 hover:border-blue-500/45",
  },
  define_term: {
    label: "define_term",
    icon: BookOpen,
    badgeBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
    borderAccent: "border-emerald-500/25 hover:border-emerald-500/45",
  },
  study_hours: {
    label: "study_hours",
    icon: Clock,
    badgeBg: "bg-orange-500/15",
    iconColor: "text-orange-400",
    borderAccent: "border-orange-500/25 hover:border-orange-500/45",
  },
};

const DEFAULT_META: ToolMeta = {
  label: "tool",
  icon: Wrench,
  badgeBg: "bg-indigo-500/15",
  iconColor: "text-indigo-400",
  borderAccent: "border-indigo-500/25 hover:border-indigo-500/45",
};

interface ToolCallCardProps {
  tool: ToolCallItem;
}

export function ToolCallCard({ tool }: ToolCallCardProps) {
  const [expanded, setExpanded] = React.useState(false);
  const meta = TOOL_META[tool.name] ?? { ...DEFAULT_META, label: tool.name };
  const Icon = meta.icon;
  const isRunning = tool.status === "running";
  const panelId = `tool-panel-${tool.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "rounded-2xl border bg-card/70 backdrop-blur-md shadow-sm transition-colors",
        meta.borderAccent
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs sm:text-sm rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-xl",
              meta.badgeBg
            )}
          >
            <Icon className={cn("h-3.5 w-3.5", meta.iconColor)} />
          </span>
          <span className="font-mono font-medium text-foreground truncate">
            {meta.label}
          </span>
          <span className="hidden sm:inline text-xs text-muted-foreground truncate">
            {isRunning ? "Running tool..." : "Completed"}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRunning ? (
            <Loader2
              className="h-4 w-4 animate-spin text-indigo-400"
              aria-label="Tool running"
            />
          ) : (
            <CheckCircle2
              className="h-4 w-4 text-emerald-400"
              aria-label="Tool completed"
            />
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform duration-200",
              expanded && "rotate-180"
            )}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 px-3.5 py-3 space-y-2.5 text-xs">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Arguments
                </div>
                <pre className="rounded-xl bg-muted/60 p-2.5 font-mono text-[11px] text-foreground overflow-x-auto">
                  {JSON.stringify(tool.args, null, 2)}
                </pre>
              </div>
              {tool.output !== undefined && (
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1">
                    Output
                  </div>
                  <div className="rounded-xl bg-muted/60 p-2.5 font-mono text-[11px] text-foreground break-words">
                    {tool.output}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
