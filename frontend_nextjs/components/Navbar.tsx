"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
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
  href,
  children,
}: {
  label: string;
  count?: number;
  href?: string;
  children: React.ReactNode;
}) {
  const className =
    "relative flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 hover:bg-surface hover:text-foreground dark:text-zinc-400 dark:hover:bg-surface";
  const ariaLabel = count ? `${label} (${count} unread)` : label;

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
      <Link href={href} aria-label={ariaLabel} className={className}>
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

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <SearchBar className="w-full max-w-xl" {...searchProps} />
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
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
