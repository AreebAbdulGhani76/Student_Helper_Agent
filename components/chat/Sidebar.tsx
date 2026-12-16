"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Check,
  GraduationCap,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatThread } from "@/types/chat";

interface SidebarProps {
  threads: ChatThread[];
  activeThreadId: string;
  isOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSelectThread: (id: string) => void;
  onRenameThread: (id: string, title: string) => void;
  onDeleteThread: (id: string) => void;
}

export function Sidebar({
  threads,
  activeThreadId,
  isOpen,
  onCloseMobile,
  onToggleCollapse,
  onNewChat,
  onSelectThread,
  onRenameThread,
  onDeleteThread,
}: SidebarProps) {
  const pathname = usePathname();
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftTitle, setDraftTitle] = React.useState("");

  const startRename = (thread: ChatThread) => {
    setEditingId(thread.id);
    setDraftTitle(thread.title);
  };

  const commitRename = (id: string) => {
    if (draftTitle.trim()) {
      onRenameThread(id, draftTitle);
    }
    setEditingId(null);
  };

  const sidebarContent = (
    <div className="flex h-full w-72 flex-col border-r border-border/70 bg-card/80 backdrop-blur-xl">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/60">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-foreground">
              Student Helper
            </div>
            <div className="text-[11px] text-muted-foreground">
              LangChain AI Agent
            </div>
          </div>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          className="hidden md:inline-flex text-muted-foreground hover:text-foreground"
        >
          <PanelLeftClose className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onCloseMobile}
          aria-label="Close navigation drawer"
          className="md:hidden text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Primary actions */}
      <div className="p-3 space-y-2">
        <Button
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full justify-start gap-2 rounded-xl"
        >
          <Plus className="h-4 w-4" />
          New chat
        </Button>

        <Link
          href="/planner"
          onClick={onCloseMobile}
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            pathname === "/planner"
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
          )}
        >
          <CalendarClock className="h-4 w-4 text-indigo-400" />
          Study Planner
        </Link>
      </div>

      {/* Saved threads */}
      <div className="px-4 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Recent Chats
      </div>

      <nav
        aria-label="Saved conversations"
        className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-1"
      >
        {threads.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            Your previous chats will appear here.
          </div>
        ) : (
          threads.map((thread) => {
            const isActive = thread.id === activeThreadId && pathname === "/";
            const isEditing = editingId === thread.id;

            return (
              <div
                key={thread.id}
                className={cn(
                  "group relative flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-accent/90 text-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />

                {isEditing ? (
                  <div className="flex flex-1 items-center gap-1 min-w-0">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(thread.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      aria-label="Rename chat title"
                      className="w-full rounded-lg bg-background px-2 py-0.5 text-xs text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(thread.id)}
                      aria-label="Save chat title"
                      className="p-1 text-emerald-400 hover:text-emerald-300"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(thread.id);
                        onCloseMobile();
                      }}
                      className="flex-1 truncate text-left text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    >
                      {thread.title}
                    </button>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => startRename(thread)}
                        aria-label={`Rename ${thread.title}`}
                        className="rounded-lg p-1 text-muted-foreground hover:bg-background/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteThread(thread.id)}
                        aria-label={`Delete ${thread.title}`}
                        className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 288, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="hidden md:block h-full shrink-0 overflow-hidden"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 h-full w-72"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
