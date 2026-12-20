"use client";

import { ExternalLink } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import useSWR from "swr";
import { aiKeysCopy as t, providerCards, type ProviderCopy } from "@/content/ai-keys";
import { usdText } from "@/config/money";
import { api, errorMessage, fetcher } from "@/lib/api";
import { Button, Tag, cn } from "@/ui";
import { Card, FIELD, FieldRow, LoadError, ROW_LINE, Status } from "./parts";

interface Status1 {
  connected: boolean;
  last4: string | null;
  unreadable?: boolean;
  limits?: { images: number; videos: number; usd?: number };
  usage?: { images: number; videos: number; usd?: number };
}
type Providers = { providers: Record<string, Status1> };

/** One provider's key: saved encrypted, only ever shown again as its last 4 characters. */
function ProviderCard({ provider, state, onChanged }: { provider: ProviderCopy; state: Status1; onChanged: () => Promise<unknown> }) {
  const id = useId();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState<"save" | "test" | "remove" | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const url = `/api/account/ai-keys/${provider.id}`;

  const work = async (what: "save" | "test" | "remove", job: () => Promise<string | { fail: string }>) => {
    setBusy(what);
    setOk(null);
    setProblem(null);
    try {
      const done = await job();
      if (typeof done === "object") setProblem(done.fail);
      else setOk(done);
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return setProblem(t.needKey);
    void work("save", async () => {
      await api(url, { method: "PUT", body: { key } });
      setKey("");
      await onChanged();
      return t.saved;
    });
  };
  const test = () =>
    work("test", async () => {
      const r = await api<{ ok: boolean; message: string }>(`${url}/test`, { method: "POST" });
      return r.ok ? r.message : { fail: r.message };
    });
  const remove = () =>
    work("remove", async () => {
      await api(url, { method: "DELETE" });
      await onChanged();
      return t.removed;
    });

  const [imgLimit, setImgLimit] = useState<string | null>(null);
  const [vidLimit, setVidLimit] = useState<string | null>(null);
  const [usdLimit, setUsdLimit] = useState<string | null>(null);
  const hasUsd = provider.id === "wavespeed" && state.limits?.usd !== undefined;
  const saveLimits = (e: FormEvent) => {
    e.preventDefault();
    void work("save", async () => {
      await api(`${url}/limits`, { method: "PATCH", body: { images: Number(imgLimit ?? state.limits?.images), videos: Number(vidLimit ?? state.limits?.videos), ...(hasUsd ? { usd: (usdLimit ?? String(state.limits?.usd)).replace(",", ".") } : {}) } });
      setImgLimit(null);
      setVidLimit(null);
      setUsdLimit(null);
      await onChanged();
      return t.limitSaved;
    });
  };

  const chip = state.connected ? <Tag tone="brand">{t.connected(state.last4 ?? "")}</Tag> : <Tag tone="neutral">{t.disconnected}</Tag>;
  return (
    <Card id={`ai-key-${provider.id}`} title={provider.name} aside={chip}>
      <form onSubmit={save} className="flex flex-col" aria-label={provider.name}>
        <p className="pb-3 text-sm leading-5 text-text-secondary">{provider.about}</p>
        <FieldRow
          label={t.label}
          htmlFor={`${id}-key`}
          help={
            <>
              <span id={`${id}-help`}>{t.help}</span>{" "}
              <a href={provider.getKeyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand underline-offset-4 hover:underline focus-visible:underline">
                {provider.getKey}
                <ExternalLink className="size-3" strokeWidth={1.5} aria-hidden />
              </a>
            </>
          }
        >
          <input
            id={`${id}-key`}
            type="password"
            className={FIELD}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={state.connected ? t.placeholderReplace : t.placeholderEmpty}
            autoComplete="new-password"
            spellCheck={false}
            maxLength={200}
            aria-describedby={`${id}-help`}
          />
        </FieldRow>
        <div className={cn("flex flex-wrap items-center gap-3 pt-3", ROW_LINE)}>
          <Button type="submit" variant="lime" size="sm" disabled={busy !== null || !key.trim()}>
            {busy === "save" ? t.saving : t.save}
          </Button>
          <Button type="button" variant="soft" size="sm" onClick={test} disabled={busy !== null || !state.connected}>
            {busy === "test" ? t.testing : t.test}
          </Button>
          {state.connected ? (
            <Button type="button" variant="outline" size="sm" onClick={remove} disabled={busy !== null}>
              {busy === "remove" ? t.removing : t.remove}
            </Button>
          ) : null}
        </div>
        {state.unreadable ? (
          <p className="pt-3 text-sm leading-5 text-danger" role="alert">
            {t.unreadable}
          </p>
        ) : null}
        {ok || problem ? (
          <div className="pt-3" aria-live="polite">
            <Status ok={ok} error={problem} />
          </div>
        ) : null}
      </form>
      {state.connected && state.limits ? (
        <form onSubmit={saveLimits} className={cn("mt-3 flex flex-col gap-2 pt-3", ROW_LINE)} aria-label={`${t.limitTitle} ${provider.name}`}>
          <p className="text-sm leading-5 font-medium text-text-primary">{t.limitTitle}</p>
          <p className="text-xs leading-4 text-text-muted">{t.limitHelp}</p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs text-text-secondary">
              {t.limitImages}
              <input type="number" min={0} max={500} inputMode="numeric" className={cn(FIELD, "w-24")} value={imgLimit ?? String(state.limits.images)} onChange={(e) => setImgLimit(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-text-secondary">
              {t.limitVideos}
              <input type="number" min={0} max={500} inputMode="numeric" className={cn(FIELD, "w-24")} value={vidLimit ?? String(state.limits.videos)} onChange={(e) => setVidLimit(e.target.value)} />
            </label>
            {hasUsd ? (
              <label className="flex flex-col gap-1 text-xs text-text-secondary">
                {t.limitUsd}
                <input type="number" min={0} max={1000} step={0.5} inputMode="decimal" className={cn(FIELD, "w-28")} value={usdLimit ?? String(state.limits.usd)} onChange={(e) => setUsdLimit(e.target.value)} aria-describedby={`${id}-usd`} />
              </label>
            ) : null}
            <Button type="submit" variant="soft" size="sm" disabled={busy !== null || (imgLimit === null && vidLimit === null && usdLimit === null)}>
              {t.limitSave}
            </Button>
          </div>
          {hasUsd ? (
            <p id={`${id}-usd`} className="text-xs leading-4 text-text-muted">
              {t.limitUsdHelp}
            </p>
          ) : null}
          <p className="text-xs leading-4 text-text-muted">{t.usage(state.usage?.images ?? 0, state.usage?.videos ?? 0)}</p>
          {hasUsd ? <p className="text-xs leading-4 text-text-muted">{t.usageUsd(usdText(state.usage?.usd ?? 0))}</p> : null}
        </form>
      ) : null}
    </Card>
  );
}

/** «Claves de IA»: one compact card per provider. */
export function AiKeys() {
  const { data, error, isLoading, mutate } = useSWR<Providers>("/api/account/ai-keys", fetcher);
  return (
    <div id="ai-keys" className="flex scroll-mt-4 flex-col gap-3">
      <div className="flex flex-col gap-1 px-1">
        <h2 className="text-sm leading-5 font-medium text-text-primary">{t.title}</h2>
        <p className="text-sm leading-5 text-text-secondary">{t.intro}</p>
      </div>
      {error ? (
        <LoadError message={errorMessage(error)} onRetry={() => mutate()} />
      ) : isLoading || !data ? (
        <div className="shimmer h-[200px] rounded-2xl bg-border-subtle" />
      ) : (
        providerCards.map((p) => <ProviderCard key={p.id} provider={p} state={data.providers[p.id] ?? { connected: false, last4: null }} onChanged={() => mutate()} />)
      )}
    </div>
  );
}
