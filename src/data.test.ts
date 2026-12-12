import { describe, expect, it } from "vitest";
import { assumptions, compact, estimate, money, sampleCampaigns, scenarios } from "./data";

describe("estimate", () => {
  it("computes the full funnel from the stated sample assumptions", () => {
    const row = estimate({ objective: "Sales", dailyBudget: 35, days: 21 });
    expect(row.totalBudget).toBe(735);
    expect(row.impressions).toBe(Math.round((735 / assumptions.Sales.cpm) * 1000));
    expect(row.reach).toBe(Math.round(row.impressions * 0.72));
    expect(row.clicks).toBe(Math.round(row.impressions * assumptions.Sales.clickRate));
    expect(row.landingViews).toBe(Math.round(row.clicks * assumptions.Sales.landingRate));
    expect(row.results).toBe(Math.round(row.landingViews * assumptions.Sales.resultRate));
    expect(row.costPerResult).toBeCloseTo(row.totalBudget / row.results, 6);
    expect(row.costPerClick).toBeCloseTo(row.totalBudget / row.clicks, 6);
    expect(row.frequency).toBeCloseTo(row.impressions / row.reach, 6);
  });

  it("keeps every funnel step smaller than the step before it", () => {
    for (const campaign of sampleCampaigns) {
      const row = estimate(campaign);
      expect(row.reach).toBeLessThan(row.impressions);
      expect(row.clicks).toBeLessThan(row.reach);
      expect(row.landingViews).toBeLessThanOrEqual(row.clicks);
      expect(row.results).toBeGreaterThan(0);
      expect(row.results).toBeLessThan(row.landingViews);
    }
  });

  it("scales linearly with budget when assumptions stay fixed", () => {
    const small = estimate({ objective: "Leads", dailyBudget: 10, days: 10 });
    const large = estimate({ objective: "Leads", dailyBudget: 20, days: 10 });
    expect(large.totalBudget).toBe(small.totalBudget * 2);
    expect(large.impressions).toBe(small.impressions * 2);
  });

  it("uses different assumptions per objective", () => {
    const sales = estimate({ objective: "Sales", dailyBudget: 20, days: 10 });
    const awareness = estimate({ objective: "Awareness", dailyBudget: 20, days: 10 });
    expect(awareness.impressions).toBeGreaterThan(sales.impressions);
    expect(sales.clicks).toBeGreaterThan(awareness.clicks);
  });
});

describe("scenarios", () => {
  it("orders careful below base below growth for spend and results", () => {
    const campaign = sampleCampaigns[0];
    const rows = scenarios.map((scenario) => estimate(campaign, scenario.scale));
    expect(rows[0].totalBudget).toBeLessThan(rows[1].totalBudget);
    expect(rows[1].totalBudget).toBeLessThan(rows[2].totalBudget);
    expect(rows[0].results).toBeLessThan(rows[1].results);
    expect(rows[1].results).toBeLessThan(rows[2].results);
  });

  it("keeps the base plan identical to the plain estimate", () => {
    const campaign = sampleCampaigns[1];
    const base = scenarios.find((scenario) => scenario.name === "Base plan");
    expect(base).toBeDefined();
    expect(estimate(campaign, base?.scale)).toEqual(estimate(campaign));
  });
});

describe("sample data", () => {
  it("covers every objective and status with valid budgets", () => {
    expect(new Set(sampleCampaigns.map((item) => item.objective)).size).toBe(5);
    expect(new Set(sampleCampaigns.map((item) => item.status)).size).toBe(4);
    for (const campaign of sampleCampaigns) {
      expect(campaign.dailyBudget).toBeGreaterThan(0);
      expect(campaign.days).toBeGreaterThan(0);
      expect(campaign.audienceSize).toBeGreaterThan(0);
      expect(campaign.name.startsWith("Sample")).toBe(true);
    }
  });
});

describe("formatting", () => {
  it("formats money and compact numbers for display", () => {
    expect(money(735)).toBe("$735");
    expect(money(2.5)).toBe("$2.50");
    expect(compact(950)).toBe("950");
    expect(compact(12500)).toBe("12.5K");
    expect(compact(1500000)).toBe("1.50M");
  });
});
