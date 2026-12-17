"use client";

import * as React from "react";
import { BookOpen, Clock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PlannerFormProps {
  onSubmit: (topic: string, hoursPerTopic: number) => void;
  isLoading: boolean;
}

const QUICK_PRESETS = [
  { label: "LangChain Basics", topic: "LangChain basics", hours: 1.5 },
  { label: "Python Foundations", topic: "Python fundamentals", hours: 2 },
  { label: "Next.js App Router", topic: "Next.js frontend", hours: 1 },
];

export function PlannerForm({ onSubmit, isLoading }: PlannerFormProps) {
  const [topic, setTopic] = React.useState("");
  const [hours, setHours] = React.useState("1.5");
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTopic = topic.trim();
    const parsedHours = Number(hours);

    if (!trimmedTopic) {
      setValidationError("Please enter a subject or topic to plan.");
      return;
    }
    if (Number.isNaN(parsedHours) || parsedHours <= 0 || parsedHours > 24) {
      setValidationError("Hours per topic must be between 0.5 and 24.");
      return;
    }

    setValidationError(null);
    onSubmit(trimmedTopic, parsedHours);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border/70 bg-card/75 backdrop-blur-xl p-5 sm:p-6 shadow-lg shadow-black/5 space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <label
            htmlFor="planner-topic"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
            What do you want to study?
          </label>
          <input
            id="planner-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., LangChain basics, Python OOP, React hooks..."
            className="w-full rounded-xl border border-border bg-background/70 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="planner-hours"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
          >
            <Clock className="h-3.5 w-3.5 text-orange-400" />
            Hours per topic
          </label>
          <input
            id="planner-hours"
            type="number"
            step="0.5"
            min="0.5"
            max="24"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="w-full rounded-xl border border-border bg-background/70 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {validationError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground mr-1">
            Presets:
          </span>
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTopic(preset.topic);
                setHours(String(preset.hours));
                setValidationError(null);
              }}
              className="rounded-lg border border-border/70 bg-background/60 px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="rounded-xl sm:w-auto w-full"
        >
          <Sparkles className="h-4 w-4" />
          {isLoading ? "Generating Plan..." : "Generate Study Plan"}
        </Button>
      </div>
    </form>
  );
}
