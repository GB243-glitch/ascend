import type { ReactNode } from "react";
import { DOMAINS } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export const inputClass =
  "h-11 w-full rounded-md border border-border-strong bg-surface px-3.5 text-[15px] text-text placeholder:text-text-subtle";

export const textareaClass =
  "min-h-24 w-full rounded-md border border-border-strong bg-surface px-3.5 py-2.5 text-[15px] leading-relaxed text-text placeholder:text-text-subtle";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-[13px] font-medium", className)}>
      {label}
      {children}
      {hint && <span className="font-normal text-text-muted">{hint}</span>}
    </label>
  );
}

export function DomainSelect({ name = "domain_code", defaultValue }: { name?: string; defaultValue?: string }) {
  return (
    <select name={name} required defaultValue={defaultValue ?? ""} className={inputClass}>
      <option value="" disabled>
        Choisir un domaine
      </option>
      {DOMAINS.map((d) => (
        <option key={d.code} value={d.code}>
          {d.label}
        </option>
      ))}
    </select>
  );
}
