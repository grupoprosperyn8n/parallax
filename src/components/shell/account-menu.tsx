"use client";

import { ChevronRight, Folder, LogOut, Settings, Sparkles, UserRound, BookOpen } from "lucide-react";
import { Popover as P } from "radix-ui";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { accountWords, navWords } from "@/content/shell";
import { routes } from "@/content/site";
import { errorMessage } from "@/lib/api";
import { logOut, useSession } from "@/lib/session";
import { cn } from "@/ui";
import { Avatar } from "./parts";

function Row({ href, icon, children, onDone }: { href: string; icon: ReactNode; children: ReactNode; onDone?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onDone}
      className="flex h-8 shrink-0 items-center gap-[10px] rounded-lg pr-3 pl-4 text-sm leading-5 font-medium text-text-primary transition-colors duration-150 hover:bg-border-subtle"
    >
      <span className="flex size-4 shrink-0 items-center justify-center text-text-secondary">{icon}</span>
      {children}
    </Link>
  );
}

/**
 * Everything in the account menu, for a member: who they are and the account pages. Used in the avatar popover and in the small-screen panel.
 */
export function AccountPanel({ onDone }: { onDone?: () => void }) {
  const { member } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!member) return null;

  const name = member.name || member.handle || member.email || "";

  const out = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await logOut();
      onDone?.();
    } catch (e) {
      setProblem(errorMessage(e) || accountWords.logOutFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Link
        href={member.handle ? `${routes.profile}/${member.handle}` : routes.settings}
        onClick={onDone}
        className="flex h-[54px] shrink-0 items-center gap-3 rounded-2xl pr-[10px] pl-2 transition-colors duration-150 hover:bg-border-subtle"
      >
        <Avatar name={name} url={member.avatarUrl} size={40} />
        <span className="flex min-w-0 grow flex-col">
          <span className="truncate text-sm leading-5 font-medium text-text-primary">{name}</span>
          <span className="truncate text-sm leading-5 text-text-secondary">{member.handle ? `@${member.handle}` : member.email}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-text-secondary" strokeWidth={1.5} aria-hidden />
      </Link>

      <nav aria-label={navWords.account} className="flex flex-col pt-[2px]">
        {member.handle ? (
          <Row href={`${routes.profile}/${member.handle}`} icon={<UserRound className="size-4" strokeWidth={1.5} aria-hidden />} onDone={onDone}>
            {accountWords.viewProfile}
          </Row>
        ) : null}
        <Row href={routes.settings} icon={<Settings className="size-4" strokeWidth={1.5} aria-hidden />} onDone={onDone}>
          {accountWords.settings}
        </Row>
        <Row href={routes.library} icon={<Folder className="size-4" strokeWidth={1.5} aria-hidden />} onDone={onDone}>
          {accountWords.library}
        </Row>
        <Row href={routes.whatsNew} icon={<Sparkles className="size-4" strokeWidth={1.5} aria-hidden />} onDone={onDone}>
          {accountWords.whatsNew}
        </Row>
        <Row href={routes.guide} icon={<BookOpen className="size-4" strokeWidth={1.5} aria-hidden />} onDone={onDone}>
          {accountWords.help}
        </Row>
      </nav>

      <div className="flex flex-col border-t border-[#FFFFFF14]">
        <button
          type="button"
          onClick={out}
          disabled={busy}
          className="mt-1 flex h-8 shrink-0 items-center gap-[10px] rounded-lg pr-3 pl-4 text-left text-sm leading-5 font-medium text-text-primary transition-colors duration-150 hover:bg-border-subtle disabled:opacity-60"
        >
          <LogOut className="size-4 shrink-0 text-text-secondary" strokeWidth={1.5} aria-hidden />
          {busy ? accountWords.loggingOut : accountWords.logOut}
        </button>
        {problem ? (
          <p role="alert" className="px-4 pt-1 pb-1 text-xs leading-4 text-danger">
            {problem}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** The avatar in either bar. It opens the account menu drawn in the design (290px wide). */
export function AccountMenu({ size }: { size: 24 | 32 }) {
  const { member } = useSession();
  const [open, setOpen] = useState(false);
  if (!member) return null;
  const name = member.name || member.handle || member.email || "";
  return (
    <P.Root open={open} onOpenChange={setOpen}>
      <P.Trigger aria-label={navWords.account} className={cn("shrink-0 rounded-full", open && "ring-2 ring-brand")}>
        <Avatar name={name} url={member.avatarUrl} size={size} />
      </P.Trigger>
      <P.Portal>
        <P.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          aria-label={navWords.account}
          className="z-50 flex max-h-[calc(100dvh-64px)] w-[290px] animate-rise-in flex-col overflow-y-auto rounded-3xl border border-[#FFFFFF14] bg-[#1C1E20F2] p-[6px] text-text-primary outline-none [box-shadow:#00000066_0px_16px_40px] backdrop-blur-[32px] scroll-quiet"
        >
          <AccountPanel onDone={() => setOpen(false)} />
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
