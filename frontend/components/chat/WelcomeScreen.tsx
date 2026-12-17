"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StarterCard {
  prompt: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const STARTER_CARDS: StarterCard[] = [
  {
    prompt: "When is the LangChain class?",
    title: "When is the LangChain class?",
    subtitle: "Check live course schedule",
    icon: Calendar,
    accent: "text-blue-400 bg-blue-500/15",
  },
  {
    prompt: "What is an agent?",
    title: "What is an agent?",
    subtitle: "Look up AI glossary terms",
    icon: BookOpen,
    accent: "text-emerald-400 bg-emerald-500/15",
  },
  {
    prompt: "5 topics, 1.5 hours each. Total time?",
    title: "5 topics, 1.5 hours each. Total time?",
    subtitle: "Estimate total study hours",
    icon: Clock,
    accent: "text-orange-400 bg-orange-500/15",
  },
  {
    prompt: "Hi, I'm Ali!",
    title: "Hi, I'm Ali!",
    subtitle: "Introduce yourself to thread memory",
    icon: Sparkles,
    accent: "text-violet-400 bg-violet-500/15",
  },
];

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 overflow-hidden">
      {/* Faint animated gradient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[380px] w-[520px] rounded-full bg-gradient-to-tr from-indigo-500/20 via-violet-500/15 to-blue-500/10 blur-3xl animate-pulse-glow"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-2xl text-center"
      >
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
          <GraduationCap className="h-7 w-7" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          How can I help you study today?
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
          Ask about Python or LangChain class timings, AI concepts, or calculate
          your study hours. Off-topic questions are guarded automatically.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {STARTER_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.prompt}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.06 * idx }}
                onClick={() => onSelectPrompt(card.prompt)}
                className="group flex items-start gap-3.5 rounded-2xl border border-border/70 bg-card/70 backdrop-blur-xl p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-md hover:shadow-indigo-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                    card.accent
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {card.title}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {card.subtitle}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
