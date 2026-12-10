import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";
import { ProgressBar, clampPercent } from "@/components/ui/progress-bar";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";

describe("Button", () => {
  it("est désactivé et signalé occupé pendant le chargement", () => {
    render(<Button loading>Enregistrer</Button>);
    const button = screen.getByRole("button", { name: "Enregistrer" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("est de type button par défaut, pour ne pas soumettre un formulaire par erreur", () => {
    render(<Button>Annuler</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });
});

describe("ProgressBar", () => {
  it("borne la valeur entre 0 et 100", () => {
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(140)).toBe(100);
    expect(clampPercent(Number.NaN)).toBe(0);
  });

  it("expose sa valeur aux technologies d'assistance", () => {
    render(<ProgressBar value={62.4} label="Objectif lecture" />);
    const bar = screen.getByRole("progressbar", { name: "Objectif lecture" });
    expect(bar).toHaveAttribute("aria-valuenow", "62");
  });
});

describe("ScoreRing", () => {
  it("annonce le score", () => {
    render(<ScoreRing score={72} />);
    expect(screen.getByRole("img", { name: "score global : 72 sur 100" })).toBeInTheDocument();
  });

  it("n'invente pas de score sans données", () => {
    render(<ScoreRing score={null} />);
    expect(screen.getByRole("img", { name: "score global : pas encore de données" })).toBeInTheDocument();
    expect(screen.getByText("–")).toBeInTheDocument();
  });
});

describe("Badge", () => {
  it("écrit l'état en toutes lettres", () => {
    render(<Badge tone="warning">En retard</Badge>);
    expect(screen.getByText("En retard")).toBeInTheDocument();
  });
});
