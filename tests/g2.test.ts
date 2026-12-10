import { describe, expect, it } from "vitest";
import { metricTrend } from "@/lib/scores";
import { parseDecimal, parseMetric, parseMetricEntry } from "@/lib/validation";
import { METRIC_PRESETS } from "@/lib/metric-presets";
import { DOMAINS } from "@/lib/navigation";

function form(entries: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
}

describe("nombres saisis", () => {
  it("accepte la virgule et le point", () => {
    expect(parseDecimal("72,5")).toBe(72.5);
    expect(parseDecimal("72.5")).toBe(72.5);
    expect(parseDecimal("10 000")).toBe(10000);
    expect(parseDecimal("-3")).toBe(-3);
  });

  it("refuse ce qui n'est pas un nombre", () => {
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("abc")).toBeNull();
    expect(parseDecimal("1e20")).toBeNull();
    expect(parseDecimal("1,2,3")).toBeNull();
  });
});

describe("mesures", () => {
  it("valide une mesure", () => {
    expect(parseMetric(form({ domain_code: "physical", name: "Poids", unit: "kg", direction: "down", target_value: "70,5" }))).toEqual({
      ok: true,
      data: { domain_code: "physical", name: "Poids", unit: "kg", direction: "down", target_value: 70.5 },
    });
    expect(parseMetric(form({ domain_code: "physical", name: "", direction: "up" })).ok).toBe(false);
    expect(parseMetric(form({ domain_code: "physical", name: "X", direction: "sideways" })).ok).toBe(false);
    expect(parseMetric(form({ domain_code: "physical", name: "X", target_value: "beaucoup" })).ok).toBe(false);
  });

  it("valide un relevé, jamais dans le futur", () => {
    const id = "40000000-0000-0000-0000-000000000001";
    expect(parseMetricEntry(form({ metric_id: id, value: "8,5" }), "2026-12-10")).toEqual({
      ok: true,
      data: { metric_id: id, value: 8.5, recorded_on: "2026-12-10" },
    });
    expect(parseMetricEntry(form({ metric_id: id, value: "8", recorded_on: "2026-12-11" }), "2026-12-10").ok).toBe(false);
    expect(parseMetricEntry(form({ metric_id: "x", value: "8" }), "2026-12-10").ok).toBe(false);
  });

  it("lit la tendance dans le sens choisi", () => {
    expect(metricTrend([75, 74, 73.5], "down")).toEqual({ delta: -1.5, trend: "progress" });
    expect(metricTrend([75, 76], "down")).toEqual({ delta: 1, trend: "decline" });
    expect(metricTrend([10, 20], "up")).toEqual({ delta: 10, trend: "progress" });
    expect(metricTrend([10, 20], "neutral").trend).toBe("stable");
    expect(metricTrend([10], "up")).toEqual({ delta: null, trend: "unknown" });
  });

  it("propose des suggestions pour chaque domaine", () => {
    for (const d of DOMAINS) expect(METRIC_PRESETS[d.code].length).toBeGreaterThan(0);
  });
});
