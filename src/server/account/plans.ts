import { PLANS, planOf } from "@/config/economy";

/**
 * What the plan picker shows. Plan ids, concurrency, monthly credits and the monthly price
 * come from `PLANS` in `@/config/economy`, so there is one source for limits. Wording, yearly
 * prices and feature lists live here.
 */

export type Interval = "month" | "year";
export const INTERVALS: Interval[] = ["month", "year"];

export interface PlanCard {
  id: string;
  name: string;
  tagline: string;
  /** Order on the page, cheapest first. Higher rank = bigger plan. */
  rank: number;
  /** Price in US cents for one month on monthly billing. */
  priceMonthCents: number;
  /** Price in US cents for one year on yearly billing (charged once a year). */
  priceYearCents: number;
  /** The yearly price spread over twelve months, for "per month, billed yearly". */
  priceYearPerMonthCents: number;
  /** Whole percent saved by paying yearly. */
  yearlySavingPercent: number;
  /** Whole credits granted each month, on either billing interval. */
  monthlyCredits: number;
  /** Jobs that may be queued or running at once. */
  concurrency: number;
  features: string[];
  highlight: string | null;
}

interface Copy {
  tagline: string;
  features: string[];
  highlight: string | null;
  /** Months charged for a year. 10 means two months free. */
  yearMonths: number;
}

const COPY: Record<string, Copy> = {
  free: {
    tagline: "Probá todos los estudios a tu ritmo.",
    features: ["Créditos de bienvenida al registrarte", "Todos los estudios de imagen, video y audio", "Biblioteca privada", "Uso personal"],
    highlight: null,
    yearMonths: 0,
  },
  plus: {
    tagline: "Para crear todas las semanas.",
    features: ["Créditos nuevos cada mes", "Más tareas en simultáneo", "Uso comercial", "Recargá cuando quieras"],
    highlight: null,
    yearMonths: 10,
  },
  pro: {
    tagline: "Para quien crea todos los días.",
    features: ["El triple de créditos que Plus", "Cola más rápida y más tareas en simultáneo", "Uso comercial", "Acceso anticipado a modelos nuevos"],
    highlight: "El más elegido",
    yearMonths: 10,
  },
  studio: {
    tagline: "Para video pesado y trabajo por lotes.",
    features: ["El mayor cupo mensual de créditos", "La mayor cantidad de tareas en simultáneo", "Uso comercial", "Acceso anticipado a modelos y herramientas nuevas"],
    highlight: "El mejor precio por crédito",
    yearMonths: 10,
  },
};

const FALLBACK: Copy = { tagline: "", features: [], highlight: null, yearMonths: 10 };

const ORDER = Object.keys(PLANS);

export function planCard(id: string): PlanCard {
  const p = planOf(id);
  const copy = COPY[p.id] ?? FALLBACK;
  const month = Math.round(p.priceUsd * 100);
  const year = month * copy.yearMonths;
  return {
    id: p.id,
    name: p.name,
    tagline: copy.tagline,
    rank: ORDER.indexOf(p.id),
    priceMonthCents: month,
    priceYearCents: year,
    priceYearPerMonthCents: Math.round(year / 12),
    yearlySavingPercent: month > 0 ? Math.round((1 - year / (month * 12)) * 100) : 0,
    monthlyCredits: p.monthlyCredits,
    concurrency: p.concurrency,
    features: copy.features,
    highlight: copy.highlight,
  };
}

export function catalog(): PlanCard[] {
  return ORDER.map(planCard);
}

export function isPlanId(id: unknown): id is string {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(PLANS, id);
}

export function priceCents(planId: string, interval: Interval): number {
  const c = planCard(planId);
  return interval === "year" ? c.priceYearCents : c.priceMonthCents;
}
