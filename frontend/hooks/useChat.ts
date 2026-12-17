"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streamChat } from "@/lib/api";
import type { ChatMessage, ChatThread, ToolCallItem } from "@/types/chat";

const STORAGE_KEY = "student-helper-threads-v1";

function loadThreads(): ChatThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ChatThread[]) : [];
  } catch {
    return [];
  }
}

function saveThreads(threads: ChatThread[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage quota errors
  }
}

function formatThreadTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\s+/g, " ");
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41)}...`;
}

export function useChat() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const saved = loadThreads();
    setThreads(saved);
    setActiveThreadId(crypto.randomUUID());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      saveThreads(threads);
    }
  }, [threads, isHydrated]);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const messages: ChatMessage[] = activeThread?.messages ?? [];

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const newChat = useCallback(() => {
    stopGeneration();
    setActiveThreadId(crypto.randomUUID());
  }, [stopGeneration]);

  const selectThread = useCallback(
    (id: string) => {
      if (id === activeThreadId) return;
      stopGeneration();
      setActiveThreadId(id);
    },
    [activeThreadId, stopGeneration]
  );

  const renameThread = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, title: trimmed, updatedAt: Date.now() } : t
      )
    );
  }, []);

  const deleteThread = useCallback(
    (id: string) => {
      setThreads((prev) => prev.filter((t) => t.id !== id));
      if (id === activeThreadId) {
        stopGeneration();
        setActiveThreadId(crypto.randomUUID());
      }
    },
    [activeThreadId, stopGeneration]
  );

  const runAssistantStream = useCallback(
    async (prompt: string, targetThreadId: string) => {
      stopGeneration();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      const assistantId = crypto.randomUUID();
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        toolCalls: [],
        createdAt: Date.now(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                messages: [...t.messages, assistantPlaceholder],
                updatedAt: Date.now(),
              }
            : t
        )
      );

      const updateAssistant = (
        updater: (msg: ChatMessage) => ChatMessage
      ): void => {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId ? updater(m) : m
                  ),
                  updatedAt: Date.now(),
                }
              : t
          )
        );
      };

      try {
        for await (const event of streamChat(
          prompt,
          targetThreadId,
          controller.signal
        )) {
          if (controller.signal.aborted) break;

          switch (event.type) {
            case "tool_start": {
              const newTool: ToolCallItem = {
                id: event.id,
                name: event.name,
                args: event.args,
                status: "running",
              };
              updateAssistant((m) => ({
                ...m,
                toolCalls: [...(m.toolCalls ?? []), newTool],
              }));
              break;
            }
            case "tool_end": {
              updateAssistant((m) => ({
                ...m,
                toolCalls: (m.toolCalls ?? []).map((tc) =>
                  tc.id === event.id
                    ? { ...tc, output: event.output, status: "completed" }
                    : tc
                ),
              }));
              break;
            }
            case "token": {
              updateAssistant((m) => ({
                ...m,
                content: m.content + event.content,
              }));
              break;
            }
            case "blocked": {
              updateAssistant((m) => ({
                ...m,
                content: event.content,
                isBlocked: true,
              }));
              break;
            }
            case "error": {
              updateAssistant((m) => ({
                ...m,
                content: event.content,
                isError: true,
              }));
              break;
            }
            case "done": {
              break;
            }
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          const message =
            err instanceof Error ? err.message : "Unexpected streaming error";
          updateAssistant((m) => ({
            ...m,
            content: message,
            isError: true,
          }));
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [stopGeneration]
  );

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const content = rawContent.trim();
      if (!content || isStreaming) return;

      const targetThreadId = activeThreadId || crypto.randomUUID();
      if (!activeThreadId) {
        setActiveThreadId(targetThreadId);
      }

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        createdAt: Date.now(),
      };

      setThreads((prev) => {
        const exists = prev.some((t) => t.id === targetThreadId);
        if (exists) {
          return prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: [...t.messages, userMsg],
                  updatedAt: Date.now(),
                }
              : t
          );
        }
        const newThread: ChatThread = {
          id: targetThreadId,
          title: formatThreadTitle(content),
          messages: [userMsg],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        return [newThread, ...prev];
      });

      await runAssistantStream(content, targetThreadId);
    },
    [activeThreadId, isStreaming, runAssistantStream]
  );

  const regenerateLast = useCallback(async () => {
    if (isStreaming || !activeThread) return;
    const msgs = activeThread.messages;
    const lastUserIndex = [...msgs]
      .reverse()
      .findIndex((m) => m.role === "user");
    if (lastUserIndex === -1) return;

    const actualUserIndex = msgs.length - 1 - lastUserIndex;
    const lastUserMessage = msgs[actualUserIndex];

    // Remove messages after the last user message
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.slice(0, actualUserIndex + 1),
              updatedAt: Date.now(),
            }
          : t
      )
    );

    await runAssistantStream(lastUserMessage.content, activeThread.id);
  }, [activeThread, isStreaming, runAssistantStream]);

  return {
    threads,
    activeThreadId,
    messages,
    isHydrated,
    isStreaming,
    sendMessage,
    stopGeneration,
    regenerateLast,
    newChat,
    selectThread,
    renameThread,
    deleteThread,
  };
}
