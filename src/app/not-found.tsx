import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";
import { routes } from "@/content/site";
import { ButtonLink } from "@/ui";

export const metadata: Metadata = { title: "No encontrado" };

export default function NotFound() {
  return (
    <AppShell>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <p className="font-display text-5xl leading-none font-bold text-brand">404</p>
        <h1 className="font-display text-2xl leading-7 font-bold text-text-primary uppercase">No hay nada en esta dirección</h1>
        <p className="max-w-[420px] text-sm leading-5 text-text-muted">Puede que la página se haya movido o que todavía no esté hecha. El estudio de imagen está abierto.</p>
        <ButtonLink href={routes.image} variant="lime" size="md">
          Ir a Imagen
        </ButtonLink>
      </div>
    </AppShell>
  );
}
