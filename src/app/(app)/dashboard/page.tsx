import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ScoreRing } from "@/components/ui/score-ring";
import { ButtonLink } from "@/components/ui/button";
import { DOMAINS } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] text-text-muted">Aujourd&apos;hui</p>
          <h1 className="font-display text-3xl font-semibold">Votre journée</h1>
        </div>
        <ButtonLink href="/revues/quotidienne">Commencer la revue du soir</ButtonLink>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="flex flex-col items-center gap-6 sm:flex-row lg:col-span-5">
          <ScoreRing score={null} />
          <div className="flex w-full flex-1 flex-col gap-2.5">
            {DOMAINS.map((d) => (
              <div key={d.code} className="grid grid-cols-[96px_1fr_28px] items-center gap-2.5 text-[13px]">
                <span className="flex items-center gap-2 text-text-muted">
                  <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
                  {d.label}
                </span>
                <ProgressBar value={0} label={`Score ${d.label} : pas encore de données`} fillClassName={d.dotClass} className="h-1.5" />
                <span className="text-right tabular-nums text-text-subtle">–</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-7">
          <CardTitle>Actions prioritaires</CardTitle>
          <EmptyState
            title="Aucune action pour aujourd'hui"
            description="Vos trois actions prioritaires apparaîtront ici une fois vos premiers objectifs créés."
            action={<ButtonLink href="/objectifs" variant="secondary">Créer un objectif</ButtonLink>}
          />
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-7">
          <CardTitle>Progression</CardTitle>
          <EmptyState
            title="Pas encore d'historique"
            description="Le graphique se remplit au fil de vos revues du soir. Une semaine suffit pour voir une tendance."
          />
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-5">
          <CardTitle>Habitudes du jour</CardTitle>
          <EmptyState
            title="Aucune habitude suivie"
            description="Commencez par deux ou trois habitudes simples."
            action={<ButtonLink href="/saisie" variant="secondary">Ajouter une habitude</ButtonLink>}
          />
        </Card>
      </div>
    </div>
  );
}
