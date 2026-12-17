"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  GraduationCap,
} from "lucide-react";
import { PlannerForm } from "@/components/planner/PlannerForm";
import { PlannerSkeleton } from "@/components/planner/PlannerSkeleton";
import { StudyPlanResult } from "@/components/planner/StudyPlanResult";
import { ThemeToggle } from "@/components/theme-toggle";
import { createStudyPlan } from "@/lib/api";
import type { StudyPlan } from "@/types/planner";

export default function PlannerPage() {
  const [plan, setPlan] = React.useState<StudyPlan | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleGenerate = async (topic: string, hoursPerTopic: number) => {
    setIsLoading(true);
    setError(null);

    try {
      if (topic.toLowerCase().includes("error")) {
        throw new Error(
          "Simulated planner error: Could not generate study plan. Try another topic."
        );
      }
      const result = await createStudyPlan(
        `Plan ${topic}, ${hoursPerTopic} hours per topic`
      );
      setPlan(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate study plan."
      );
      setPlan(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-xl px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-card/70 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Chat
            </Link>

            <div className="hidden sm:flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-foreground">
                Student Helper
              </span>
            </div>
          </div>

          <ThemeToggle />
        </div>
      </header>

      <main className="relative flex-1 px-4 py-8 sm:px-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full bg-gradient-to-tr from-indigo-500/15 via-violet-500/10 to-transparent blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative z-10 mx-auto max-w-4xl space-y-6"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400">
              <CalendarClock className="h-3.5 w-3.5" />
              Structured Study Planner
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Build your study roadmap
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter a subject and how many hours you want to spend per topic.
              The agent will break it down into an ordered timeline.
            </p>
          </div>

          <PlannerForm onSubmit={handleGenerate} isLoading={isLoading} />

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <span className="text-foreground">{error}</span>
            </div>
          )}

          {isLoading ? (
            <PlannerSkeleton />
          ) : plan ? (
            <StudyPlanResult plan={plan} />
          ) : (
            !error && (
              <div className="rounded-2xl border border-dashed border-border/80 bg-card/30 p-10 text-center">
                <CalendarClock className="mx-auto h-9 w-9 text-muted-foreground/60 mb-3" />
                <h2 className="text-sm font-semibold text-foreground">
                  No study plan generated yet
                </h2>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                  Pick a preset above or type your own topic and click{" "}
                  <span className="font-medium text-foreground">
                    Generate Study Plan
                  </span>
                  .
                </p>
              </div>
            )
          )}
        </motion.div>
      </main>
    </div>
  );
}
