"use client";

import { useSyncExternalStore } from "react";
import { inputClass } from "@/components/ui/field";

const noopSubscribe = () => () => {};

function browserZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function allZones(): readonly string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return [];
  }
}

let cachedZones: readonly string[] | null = null;
function zonesSnapshot(): readonly string[] {
  cachedZones ??= allZones();
  return cachedZones;
}

/** Time zone picker, pre-selected with the browser's zone when the user has none yet. */
export function TimezoneSelect({ current, preferBrowser }: { current: string; preferBrowser: boolean }) {
  const detected = useSyncExternalStore(noopSubscribe, browserZone, () => null);
  const zones = useSyncExternalStore(noopSubscribe, zonesSnapshot, () => [] as readonly string[]);
  const selected = preferBrowser && detected ? detected : current;
  const options = zones.includes(selected) ? zones : [selected, ...zones];
  return (
    <select key={selected} name="timezone" required defaultValue={selected} className={inputClass}>
      {options.map((z) => (
        <option key={z} value={z}>
          {z.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  );
}
