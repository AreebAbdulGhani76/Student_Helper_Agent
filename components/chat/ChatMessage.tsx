"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Copy,
  GraduationCap,
  RotateCcw,
  ShieldAlert,
  User,
} from "lucide-react";
import { ToolCallCard } from "@/components/tools/ToolCallCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatMessage as ChatMessageType } from "@/types/chat";

interface ChatMessageProps {
  message: ChatMessageType;
  isLastAssistant: boolean;
  isStreaming: boolean;
  onRegenerate: () => void;
}

export function ChatMessage({
  message,
  isLastAssistant,
  isStreaming,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex justify-end gap-3"
      >
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-indigo-500 to-violet-600 px-4 py-3 text-sm text-white shadow-md shadow-indigo-500/15 whitespace-pre-wrap break-words">
          {message.content}
        </div>
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"
        >
          <User className="h-4 w-4" />
        </div>
      </motion.div>
    );
  }

  const hasToolCalls = (message.toolCalls?.length ?? 0) > 0;
  const showTypingIndicator =
    isStreaming &&
    isLastAssistant &&
    !message.content &&
    !message.isBlocked &&
    !message.isError;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-3"
    >
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20"
      >
        <GraduationCap className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        {/* Tool call cards */}
        {hasToolCalls && (
          <div className="space-y-2">
            {message.toolCalls?.map((tool) => (
              <ToolCallCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}

        {/* Blocked guardrail message */}
        {message.isBlocked ? (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200 dark:text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-400 mb-1">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Off-topic question</span>
            </div>
            <p className="text-foreground/90 leading-relaxed">
              {message.content}
            </p>
          </div>
        ) : message.isError ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold text-destructive mb-1">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Something went wrong</span>
            </div>
            <p className="text-foreground/90 leading-relaxed">
              {message.content}
            </p>
          </div>
        ) : (
          <div
            className={cn(
              "rounded-2xl border border-border/70 bg-card/75 backdrop-blur-xl px-4 py-3 text-sm text-foreground shadow-sm"
            )}
          >
            {showTypingIndicator ? (
              <div
                className="flex items-center gap-1.5 py-1"
                aria-label="Assistant is typing"
              >
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-indigo-400 animate-bounce" />
              </div>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed break-words [&>h3]:text-sm [&>h3]:font-semibold [&>h3]:mt-3 [&>h3]:mb-1.5 [&>h3:first-child]:mt-0 [&>p]:my-1.5 [&>ul]:my-1.5 [&>ul]:list-disc [&>ul]:pl-5 [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        )}

        {/* Action buttons for completed AI messages */}
        {!showTypingIndicator && message.content && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              aria-label="Copy response"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>

            {isLastAssistant && !isStreaming && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRegenerate}
                aria-label="Regenerate response"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
