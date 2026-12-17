"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Menu, PanelLeftOpen, Plus } from "lucide-react";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { Sidebar } from "@/components/chat/Sidebar";
import { WelcomeScreen } from "@/components/chat/WelcomeScreen";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useChat } from "@/hooks/useChat";

export function ChatInterface() {
  const {
    threads,
    activeThreadId,
    messages,
    isStreaming,
    sendMessage,
    stopGeneration,
    regenerateLast,
    newChat,
    selectThread,
    renameThread,
    deleteThread,
  } = useChat();

  const [desktopSidebarOpen, setDesktopSidebarOpen] = React.useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const scrollEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:flex h-full">
        <Sidebar
          threads={threads}
          activeThreadId={activeThreadId}
          isOpen={desktopSidebarOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
          onToggleCollapse={() => setDesktopSidebarOpen((prev) => !prev)}
          onNewChat={newChat}
          onSelectThread={selectThread}
          onRenameThread={renameThread}
          onDeleteThread={deleteThread}
        />
      </div>

      {/* Mobile drawer */}
      <div className="md:hidden">
        <Sidebar
          threads={threads}
          activeThreadId={activeThreadId}
          isOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
          onToggleCollapse={() => setMobileDrawerOpen(false)}
          onNewChat={newChat}
          onSelectThread={selectThread}
          onRenameThread={renameThread}
          onDeleteThread={deleteThread}
        />
      </div>

      {/* Main chat column */}
      <div className="flex flex-1 flex-col min-w-0 h-full">
        <header className="flex items-center justify-between border-b border-border/60 bg-background/80 backdrop-blur-xl px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden text-muted-foreground hover:text-foreground"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {!desktopSidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDesktopSidebarOpen(true)}
                aria-label="Expand sidebar"
                className="hidden md:inline-flex text-muted-foreground hover:text-foreground"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            )}

            <span className="text-sm font-semibold tracking-tight text-foreground">
              Student Helper Chat
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-400">
              {process.env.NEXT_PUBLIC_USE_MOCK === "false" ? "Live Agent" : "Mock Agent"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={newChat}
              className="hidden sm:inline-flex text-xs text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              New chat
            </Button>

            <Link
              href="/planner"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CalendarClock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Planner</span>
            </Link>

            <ThemeToggle />
          </div>
        </header>

        {/* Chat area */}
        {messages.length === 0 ? (
          <WelcomeScreen onSelectPrompt={sendMessage} />
        ) : (
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isLastAssistant={msg.id === lastAssistantId}
                  isStreaming={isStreaming}
                  onRegenerate={regenerateLast}
                />
              ))}
              <div ref={scrollEndRef} />
            </div>
          </main>
        )}

        <ChatInput
          onSend={sendMessage}
          onStop={stopGeneration}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
