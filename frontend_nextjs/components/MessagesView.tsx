"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Inbox, MessageCircle, Send } from "lucide-react";
import {
  fetchConversation,
  fetchConversations,
  messageAgeLabel,
  messageTimeLabel,
  notifyMessagesRead,
  sendMessage,
  type ConversationSummary,
  type ConversationThread,
} from "@/lib/messages";
import type { User } from "@/lib/session";
import Avatar from "./Avatar";
import Navbar from "./Navbar";

type MessagesViewProps = {
  user: User;
  initialConversationId?: number | null;
};

function roleLabel(role: string) {
  if (role === "employer") return "Employer";
  if (role === "freelancer") return "Freelancer";
  return role;
}

export default function MessagesView({
  user,
  initialConversationId = null,
}: MessagesViewProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [activeId, setActiveId] = useState<number | null>(initialConversationId);
  const [thread, setThread] = useState<ConversationThread | null>(null);
  const [threadLoading, setThreadLoading] = useState(initialConversationId !== null);
  const [threadError, setThreadError] = useState("");
  const [threadReload, setThreadReload] = useState(0);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  // The list is fetched once when the view opens. Threads are fetched only when
  // one is opened, per the "fetch on open" decision - no polling.
  useEffect(() => {
    let alive = true;

    fetchConversations()
      .then((next) => {
        if (!alive) return;
        setConversations(next);

        // Desktop shows both panes, so open the newest thread rather than
        // leaving an empty right-hand side. On mobile the list is the whole
        // screen; the user taps a row instead. Using the fetch callback (not a
        // second effect) also keeps the render pass free of cascading state.
        if (
          initialConversationId === null &&
          next.length > 0 &&
          window.matchMedia("(min-width: 768px)").matches
        ) {
          setThreadLoading(true);
          setActiveId(next[0].id);
        }
      })
      .catch((err: Error) => {
        if (alive) setListError(err.message);
      })
      .finally(() => {
        if (alive) setListLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [initialConversationId]);

  useEffect(() => {
    if (activeId === null) return;

    let alive = true;

    fetchConversation(activeId)
      .then((next) => {
        if (!alive) return;
        setThread(next);
        // Opening the thread is the read receipt; mirror that locally so the
        // badge clears without another round trip.
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c)),
        );
        notifyMessagesRead();
      })
      .catch((err: Error) => {
        if (!alive) return;
        setThread(null);
        setThreadError(err.message);
      })
      .finally(() => {
        if (alive) setThreadLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [activeId, threadReload]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, threadLoading]);

  const openConversation = (id: number) => {
    if (id === activeId) return;

    // Reset here, not in the fetching effect: an effect body that calls
    // setState synchronously triggers a cascading render (and the React
    // Compiler lint rule rejects it).
    setThreadLoading(true);
    setThreadError("");
    setSendError("");
    setActiveId(id);
  };

  const retryThread = () => {
    setThreadLoading(true);
    setThreadError("");
    setThreadReload((n) => n + 1);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || activeId === null || sending) return;

    setSending(true);
    setSendError("");

    try {
      const sent = await sendMessage(activeId, body);

      // Append the saved message instead of refetching the whole thread.
      setThread((prev) =>
        prev ? { ...prev, messages: [...prev.messages, sent] } : prev,
      );
      setDraft("");
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  lastMessage: {
                    body: sent.body,
                    senderId: sent.senderId,
                    createdAt: sent.createdAt,
                  },
                  updatedAt: sent.createdAt,
                }
              : c,
          )
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
      );
    } catch (err) {
      setSendError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const summary = conversations.find((c) => c.id === activeId) ?? null;
  const header = thread?.conversation ?? summary;

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Messages</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {user.role === "freelancer"
              ? "Conversations with employers about the jobs you applied to."
              : "Conversations with freelancers about your job posts."}
          </p>
        </header>

        <div className="grid h-[calc(100dvh-11rem)] min-h-[28rem] overflow-hidden rounded-xl border border-black/10 bg-background dark:border-white/10 md:h-[calc(100dvh-13rem)] md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
          <aside
            aria-label="Conversations"
            className={`${activeId !== null ? "hidden md:flex" : "flex"} min-h-0 flex-col border-black/10 bg-surface dark:border-white/10 md:border-r`}
          >
            <div className="flex items-center justify-between border-b border-black/10 px-4 py-3 dark:border-white/10">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                Conversations
              </h2>
              {conversations.length > 0 && (
                <span className="text-xs text-zinc-500">{conversations.length}</span>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {listLoading ? (
                <p className="px-4 py-8 text-center text-sm text-zinc-500">
                  Loading conversations…
                </p>
              ) : listError ? (
                <p
                  role="alert"
                  className="m-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
                >
                  {listError}
                </p>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <MessageCircle aria-hidden className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-sm font-semibold">No conversations yet</p>
                  <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                    {user.role === "freelancer"
                      ? "When your application is approved, you can message the employer here."
                      : "When you message a freelancer about an approved application, the thread appears here."}
                  </p>
                  {user.role === "freelancer" && (
                    <Link
                      href="/jobs"
                      className="mt-4 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-strong"
                    >
                      Browse jobs
                    </Link>
                  )}
                </div>
              ) : (
                <ul>
                  {conversations.map((c) => {
                    const active = c.id === activeId;

                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => openConversation(c.id)}
                          aria-current={active ? "true" : undefined}
                          className={`flex w-full gap-3 border-b border-black/5 px-4 py-3 text-left transition-colors dark:border-white/5 ${
                            active
                              ? "bg-primary/10"
                              : "hover:bg-background dark:hover:bg-background"
                          }`}
                        >
                          <Avatar name={c.participant.name} size="md" />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold">
                                {c.jobTitle} — {c.participant.name}
                              </p>
                              <span className="shrink-0 text-[11px] text-zinc-500">
                                {messageAgeLabel(c.updatedAt)}
                              </span>
                            </div>

                            <p className="mt-0.5 truncate text-xs text-zinc-500">
                              {roleLabel(c.participant.role)}
                            </p>

                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">
                                {c.lastMessage
                                  ? `${c.lastMessage.senderId === user.id ? "You: " : ""}${c.lastMessage.body}`
                                  : "No messages yet"}
                              </p>
                              {c.unreadCount > 0 && (
                                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-white">
                                  {c.unreadCount > 9 ? "9+" : c.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <section
            aria-label="Conversation"
            className={`${activeId === null ? "hidden md:flex" : "flex"} min-h-0 flex-col bg-background`}
          >
            {activeId === null ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Inbox aria-hidden className="h-7 w-7" />
                </span>
                <p className="mt-4 text-base font-semibold">Select a conversation</p>
                <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                  Pick a thread on the left to read the messages and reply.
                </p>
              </div>
            ) : (
              <>
                <header className="flex items-center gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    aria-label="Back to conversations"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-surface md:hidden"
                  >
                    <ArrowLeft aria-hidden className="h-5 w-5" />
                  </button>

                  {header && (
                    <>
                      <Avatar name={header.participant.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {header.jobTitle} — {header.participant.name}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {roleLabel(header.participant.role)}
                        </p>
                      </div>
                    </>
                  )}
                </header>

                <div
                  role="log"
                  aria-label="Messages"
                  className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
                >
                  {threadLoading ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                      Loading messages…
                    </p>
                  ) : threadError ? (
                    <div
                      role="alert"
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
                    >
                      <p>{threadError}</p>
                      <button
                        type="button"
                        onClick={retryThread}
                        className="mt-2 font-medium underline"
                      >
                        Try again
                      </button>
                    </div>
                  ) : thread && thread.messages.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-semibold">Start the conversation</p>
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        Say hello and mention the job you are asking about.
                      </p>
                    </div>
                  ) : (
                    thread?.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.mine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm sm:max-w-[75%] ${
                            m.mine
                              ? "rounded-br-md bg-primary text-white"
                              : "rounded-bl-md bg-surface text-foreground"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <p
                            className={`mt-1 text-[10px] ${
                              m.mine ? "text-white/70" : "text-zinc-500"
                            }`}
                          >
                            {messageTimeLabel(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={submit}
                  className="border-t border-black/10 px-3 py-3 dark:border-white/10"
                >
                  {sendError && (
                    <p role="alert" className="mb-2 text-xs text-red-600 dark:text-red-400">
                      {sendError}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a message…"
                      aria-label="Message"
                      maxLength={4000}
                      disabled={threadLoading || Boolean(threadError)}
                      className="h-11 min-w-0 flex-1 rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-60 dark:border-white/10"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || sending || threadLoading}
                      aria-label="Send message"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-white hover:bg-primary-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send aria-hidden className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
