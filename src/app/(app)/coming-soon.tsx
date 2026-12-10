import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

/** Placeholder for a module whose screen arrives in a later roadmap increment. */
export function ComingSoon({ title, description, increment }: { title: string; description: string; increment: string }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">{title}</h1>
      <Card>
        <EmptyState title="Bientôt disponible" description={`${description} Ce module arrive avec l'incrément ${increment} de la feuille de route.`} />
      </Card>
    </div>
  );
}
