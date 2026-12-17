"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Lightbulb } from "lucide-react";
import type { StudyPlan } from "@/types/planner";

function AnimatedCounter({ target }: { target: number }) {
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    let frameId = 0;
    const duration = 650;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Number((target * eased).toFixed(1)));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target]);

  return <span>{display}</span>;
}

interface StudyPlanResultProps {
  plan: StudyPlan;
}

export function StudyPlanResult({ plan }: StudyPlanResultProps) {
  const [completedTopics, setCompletedTopics] = React.useState<Set<number>>(
    () => new Set()
  );

  React.useEffect(() => {
    setCompletedTopics(new Set());
  }, [plan]);

  const toggleTopic = (index: number) => {
    setCompletedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const progressPercent =
    plan.topics.length > 0
      ? Math.round((completedTopics.size / plan.topics.length) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-2xl border border-border/70 bg-card/75 backdrop-blur-xl p-5 sm:p-6 shadow-xl shadow-black/5 space-y-6"
    >
      {/* Top summary: Big animated counter + progress bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Total Estimated Time
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              <AnimatedCounter target={plan.total_hours} />
            </span>
            <span className="text-base font-medium text-muted-foreground">
              hours ({plan.topics.length} topics × {plan.hours_per_topic}h)
            </span>
          </div>
        </div>

        <div className="w-full sm:w-56 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Roadmap progress</span>
            <span className="font-semibold text-foreground">
              {completedTopics.size}/{plan.topics.length} ({progressPercent}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Study plan completion progress"
            className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35 }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Numbered topic timeline */}
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Topic Timeline (click to mark complete)
        </div>

        <ol className="relative space-y-3 before:absolute before:left-4 before:top-4 before:bottom-4 before:w-px before:bg-border/80">
          {plan.topics.map((topic, index) => {
            const isDone = completedTopics.has(index);
            return (
              <motion.li
                key={`${topic}-${index}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: index * 0.05 }}
                className="relative flex items-start gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => toggleTopic(index)}
                  aria-pressed={isDone}
                  className="group relative z-10 flex w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/60 p-3.5 text-left transition-all hover:border-indigo-500/40 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isDone
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-indigo-500/15 text-indigo-400"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={`text-sm font-medium transition-colors ${
                        isDone
                          ? "line-through text-muted-foreground"
                          : "text-foreground"
                      }`}
                    >
                      {topic}
                    </span>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-muted/70 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3 w-3 text-orange-400" />
                    {plan.hours_per_topic}h
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ol>
      </div>

      {/* Highlighted quote box for study tip */}
      <blockquote className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-transparent p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
            <Lightbulb className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-400 mb-1">
              Agent Study Tip
            </div>
            <p className="text-sm text-foreground/90 leading-relaxed">
              &ldquo;{plan.tip}&rdquo;
            </p>
          </div>
        </div>
      </blockquote>
    </motion.div>
  );
}
