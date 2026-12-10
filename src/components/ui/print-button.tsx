"use client";

import { Button } from "./button";

/** Opens the browser print dialog, which also offers "Save as PDF". */
export function PrintButton({ label = "Imprimer ou enregistrer en PDF" }: { label?: string }) {
  return (
    <Button variant="secondary" className="print:hidden" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
