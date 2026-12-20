"use client";

import { Clapperboard, Cpu, Film, Layers, Plug, Sparkles } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { featureTiles, startCard, type FeatureTile } from "@/content/home";
import { routes } from "@/content/site";
import { useSession } from "@/lib/session";
import { cn } from "@/ui";

const ICONS: Record<FeatureTile["icon"], typeof Film> = {
  remix: Layers,
  video: Film,
  supercomputer: Cpu,
  cinema: Clapperboard,
  mcp: Plug,
  horizon: Sparkles,
};

const LIME_BUTTON =
  "inline-flex h-10 items-center justify-center rounded-lg bg-brand bg-[linear-gradient(180deg,#FFFF1400_0%,#FFFF14_100%)] px-4 text-sm leading-4 font-semibold whitespace-nowrap text-text-inverse shadow-[inset_0_-3px_0_#829B19,0_32px_24px_#00000026] transition-[filter] duration-150 hover:brightness-105";

/** The pink card that invites a visitor to start making things. */
function StartCard() {
  const { member, signupOpen } = useSession();
  const words = member
    ? { body: startCard.memberBody, cta: startCard.memberCta, href: routes.image }
    : signupOpen
      ? { body: startCard.body, cta: startCard.cta, href: routes.join }
      : { body: startCard.closedBody, cta: startCard.closedCta, href: routes.login };

  return (
    <div className="relative w-full lg:w-[640px] lg:shrink-0">
      <div className="relative flex min-h-[272px] flex-col overflow-hidden rounded-2xl bg-surface-primary p-4 lg:h-[272px]">
        <div
          aria-hidden
          className="absolute inset-0 rounded-2xl"
          style={{
            backgroundImage:
              "linear-gradient(180deg, #D93E97 0.8%, #BB1F7B 3.8%, #9A015F 10%, #7C004A 20%, #65003B 30%, #51002F 40%, #420028 50%, #2C0013 60%, #1A0001 70%, #0C0000 80%, #050000 100%)",
          }}
        />
        <div className="relative flex flex-1 flex-col">
          <h2 className="flex flex-col font-display text-2xl leading-7 font-bold tracking-[-0.04em] uppercase sm:text-3xl sm:leading-8">
            <span className="flex items-center gap-[6px] text-text-primary">
              {startCard.lineOne}
              <span
                aria-hidden
                className="flex size-7 items-center justify-center rounded-md shadow-[inset_0_0_0_1px_#FFFFFF33,inset_0_0_5.664px_0.944px_#FF84B9CC]"
                style={{ backgroundImage: "radial-gradient(ellipse 100% 140% at 50% 117%, #DC4F8C 0%, #ED3283 50%, #FF167B 100%)" }}
              >
                <LogoMark size={18} className="text-text-primary" />
              </span>
            </span>
            <span className="text-promo">{startCard.lineTwo}</span>
          </h2>
          <p className="mt-3 max-w-[480px] text-sm leading-5 text-[#DF99C5]">{words.body}</p>
          <div className="mt-auto pt-5">
            <Link href={words.href} className={LIME_BUTTON}>
              {words.cta}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ tile }: { tile: FeatureTile }) {
  const Icon = ICONS[tile.icon];
  return (
    <Link
      href={tile.href}
      className="group flex h-[130px] items-center justify-center rounded-2xl border border-border-subtle p-[2px] transition-colors duration-150 hover:border-border-default"
    >
      <span className="flex size-full flex-col justify-between overflow-hidden rounded-xl bg-surface-secondary-strong px-[14px] py-[14px] transition-colors duration-150 group-hover:bg-surface-tertiary">
        <Icon className="size-5 shrink-0 text-text-primary" strokeWidth={1.5} aria-hidden />
        <span className="flex min-w-0 flex-col gap-[3px]">
          <span className="flex h-6 min-w-0 items-center gap-1">
            <span className="truncate text-sm leading-6 font-semibold text-text-primary">{tile.title}</span>
            {tile.tag && (
              <span
                className={cn(
                  "flex h-[18px] shrink-0 items-center rounded-xs px-[7px] font-display text-xs leading-[18px] font-bold uppercase",
                  tile.tag.tone === "brand" ? "bg-brand text-ink" : "bg-[#5E6369] text-text-primary",
                )}
              >
                {tile.tag.label}
              </span>
            )}
          </span>
          <span className="line-clamp-2 text-xs leading-[18px] text-text-muted">{tile.sub}</span>
        </span>
      </span>
    </Link>
  );
}

/** The start card and the six studio tiles beside it. */
export function PromoFeatures() {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:justify-between">
      <StartCard />
      <nav aria-label="Studios" className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[748px] lg:shrink-0 lg:gap-x-[12px] lg:gap-y-3">
        {featureTiles.map((t) => (
          <FeatureCard key={t.id} tile={t} />
        ))}
      </nav>
    </div>
  );
}

