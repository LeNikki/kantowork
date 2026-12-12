"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, Briefcase, MessageCircle } from "lucide-react";
import { useBookmarkedJobIds } from "@/lib/bookmarks";
import { fetchUnreadMessageCount, MESSAGES_READ_EVENT } from "@/lib/messages";
import type { User } from "@/lib/session";
import Logo from "./Logo";
import NotificationsMenu from "./NotificationsMenu";
import ProfileMenu from "./ProfileMenu";
import SearchBar from "./SearchBar";

type NavbarProps = {
  user: User;
  unreadMessages?: number;
};

function IconButton({
  label,
  count,
  countNoun = "unread",
  active = false,
  current = false,
  href,
  children,
}: {
  label: string;
  count?: number;
  countNoun?: string;
  active?: boolean;
  current?: boolean;
  href?: string;
  children: React.ReactNode;
}) {
  const className = `relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface hover:text-foreground dark:hover:bg-surface ${
    active ? "bg-surface text-primary" : "text-zinc-600 dark:text-zinc-400"
  }`;
  const ariaLabel = count ? `${label} (${count} ${countNoun})` : label;

  const content = (
    <>
      {children}
      {count ? (
        <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-white">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        aria-current={current ? "page" : undefined}
        className={className}
      >
        {content}
      </Link>
    );
  }

  return (
    <button type="button" aria-label={ariaLabel} className={className}>
      {content}
    </button>
  );
}

export default function Navbar({ user, unreadMessages = 0 }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isFreelancer = user.role === "freelancer";
  const bookmarkedCount = useBookmarkedJobIds().length;
  const bookmarksActive = pathname === "/bookmarked-jobs";

  // The prop is the seed value; once the API answers, the badge reflects real
  // unread rows. Listening for the read event keeps it honest when a thread is
  // opened on the current page.
  const [liveUnread, setLiveUnread] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;

    const refresh = () => {
      fetchUnreadMessageCount()
        .then((count) => {
          if (alive) setLiveUnread(count);
        })
        .catch(() => {
          // A failed badge must never break the page; keep the seed value.
        });
    };

    refresh();
    window.addEventListener(MESSAGES_READ_EVENT, refresh);

    return () => {
      alive = false;
      window.removeEventListener(MESSAGES_READ_EVENT, refresh);
    };
  }, [pathname]);

  const messagesCount = liveUnread ?? unreadMessages;

  const searchProps = isFreelancer
    ? {
        placeholder: "Search jobs, skills, or categories...",
        label: "Search jobs, skills, or categories",
        onSubmit: (query: string) => {
          const trimmed = query.trim();
          router.push(trimmed ? `/jobs?q=${encodeURIComponent(trimmed)}` : "/jobs");
        },
      }
    : {};

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-background/95 backdrop-blur dark:border-white/10">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="KantoWork home" className="shrink-0">
          <Logo />
        </Link>

        {isFreelancer && (
          <nav aria-label="Freelancer shortcuts" className="hidden items-center gap-1 md:flex">
            <Link
              href="/bookmarked-jobs"
              aria-current={bookmarksActive ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface hover:text-foreground ${
                bookmarksActive
                  ? "bg-surface text-primary"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Bookmark aria-hidden className="h-4 w-4" />
              Bookmarked Jobs
              {bookmarkedCount > 0 && (
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary-strong dark:text-primary">
                  {bookmarkedCount}
                </span>
              )}
            </Link>
            <Link
              href="/applications"
              aria-current={pathname === "/applications" ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface hover:text-foreground ${
                pathname === "/applications"
                  ? "bg-surface text-primary"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Briefcase aria-hidden className="h-4 w-4" />
              My Applications
            </Link>
          </nav>
        )}

        {user.role === "employer" && (
          <nav aria-label="Employer shortcuts" className="hidden items-center gap-1 md:flex">
            <Link
              href="/billables"
              aria-current={pathname === "/billables" ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface hover:text-foreground ${
                pathname === "/billables"
                  ? "bg-surface text-primary"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Briefcase aria-hidden className="h-4 w-4" />
              Billables
            </Link>
          </nav>
        )}

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <SearchBar className="w-full max-w-xl" {...searchProps} />
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {isFreelancer && (
            <div className="flex items-center md:hidden">
              <IconButton
                label="Bookmarked Jobs"
                count={bookmarkedCount || undefined}
                countNoun="saved"
                active={bookmarksActive}
                current={bookmarksActive}
                href="/bookmarked-jobs"
              >
                <Bookmark aria-hidden className="h-5 w-5" />
              </IconButton>
              <IconButton
                label="My Applications"
                active={pathname === "/applications"}
                current={pathname === "/applications"}
                href="/applications"
              >
                <Briefcase aria-hidden className="h-5 w-5" />
              </IconButton>
            </div>
          )}
          <IconButton label="Messages" count={messagesCount} href="/messages">
            <MessageCircle aria-hidden className="h-5 w-5" />
          </IconButton>
          <NotificationsMenu />
          <div className="ml-1">
            <ProfileMenu user={user} />
          </div>
        </div>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <SearchBar className="w-full" {...searchProps} />
      </div>
    </header>
  );
}
