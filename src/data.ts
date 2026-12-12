export type Objective = "Sales" | "Leads" | "Traffic" | "Engagement" | "Awareness";
export type Status = "Active" | "Paused" | "Draft" | "Completed";
export type Placement = "Feed and Stories" | "Reels first" | "Search and Feed" | "Advantage placements";

export type Campaign = {
  id: number;
  name: string;
  objective: Objective;
  status: Status;
  dailyBudget: number;
  days: number;
  audience: string;
  audienceSize: number;
  placement: Placement;
  startLabel: string;
  creative: string;
};

export type Assumption = {
  cpm: number;
  clickRate: number;
  landingRate: number;
  resultRate: number;
  resultName: string;
  note: string;
};

export const objectives: Objective[] = ["Sales", "Leads", "Traffic", "Engagement", "Awareness"];
export const statuses: Status[] = ["Active", "Paused", "Draft", "Completed"];
export const placements: Placement[] = ["Feed and Stories", "Reels first", "Search and Feed", "Advantage placements"];

export const assumptions: Record<Objective, Assumption> = {
  Sales: {
    cpm: 9.5,
    clickRate: 0.014,
    landingRate: 0.72,
    resultRate: 0.038,
    resultName: "purchases",
    note: "Built for a warm product audience with a clear offer and a fast product page.",
  },
  Leads: {
    cpm: 11,
    clickRate: 0.011,
    landingRate: 0.68,
    resultRate: 0.11,
    resultName: "leads",
    note: "Built for a short form with one clear promise and a simple next step.",
  },
  Traffic: {
    cpm: 6,
    clickRate: 0.021,
    landingRate: 0.74,
    resultRate: 0.42,
    resultName: "engaged visits",
    note: "Built for useful content that earns the click and holds attention after it.",
  },
  Engagement: {
    cpm: 4.2,
    clickRate: 0.032,
    landingRate: 0.8,
    resultRate: 0.46,
    resultName: "engagements",
    note: "Built for video and carousel creative made to start a conversation.",
  },
  Awareness: {
    cpm: 5.2,
    clickRate: 0.006,
    landingRate: 0.6,
    resultRate: 0.55,
    resultName: "remembered views",
    note: "Built for reach and recall rather than clicks or immediate action.",
  },
};

export const sampleCampaigns: Campaign[] = [
  {
    id: 1,
    name: "Sample Winter Skincare Offer",
    objective: "Sales",
    status: "Active",
    dailyBudget: 35,
    days: 21,
    audience: "Women aged 25 to 44 interested in skincare and natural beauty",
    audienceSize: 840000,
    placement: "Reels first",
    startLabel: "12 December 2026",
    creative: "Short video with a before and after routine story",
  },
  {
    id: 2,
    name: "Sample Course Enquiry Drive",
    objective: "Leads",
    status: "Active",
    dailyBudget: 22,
    days: 30,
    audience: "Professionals aged 28 to 45 interested in marketing skills",
    audienceSize: 620000,
    placement: "Feed and Stories",
    startLabel: "8 December 2026",
    creative: "Carousel showing three practical course outcomes",
  },
  {
    id: 3,
    name: "Sample Clinic Appointment Push",
    objective: "Leads",
    status: "Paused",
    dailyBudget: 18,
    days: 14,
    audience: "Parents aged 30 to 50 within 15 kilometres of the sample clinic",
    audienceSize: 210000,
    placement: "Advantage placements",
    startLabel: "2 December 2026",
    creative: "Calm video story with a clear booking call",
  },
  {
    id: 4,
    name: "Sample Blog Growth Series",
    objective: "Traffic",
    status: "Active",
    dailyBudget: 12,
    days: 45,
    audience: "Small business owners who read growth and sales content",
    audienceSize: 1500000,
    placement: "Search and Feed",
    startLabel: "20 November 2026",
    creative: "Single image with a strong headline and one idea",
  },
  {
    id: 5,
    name: "Sample Product Launch Teaser",
    objective: "Awareness",
    status: "Draft",
    dailyBudget: 55,
    days: 10,
    audience: "Broad audience in Dhaka, Chattogram and Cumilla",
    audienceSize: 4200000,
    placement: "Reels first",
    startLabel: "5 January 2027",
    creative: "Fifteen second teaser with the product reveal at the end",
  },
  {
    id: 6,
    name: "Sample Community Video Series",
    objective: "Engagement",
    status: "Active",
    dailyBudget: 9,
    days: 28,
    audience: "Page followers and people who watched earlier videos",
    audienceSize: 340000,
    placement: "Feed and Stories",
    startLabel: "1 December 2026",
    creative: "Weekly question video that invites a comment",
  },
  {
    id: 7,
    name: "Sample Festive Gift Bundle",
    objective: "Sales",
    status: "Completed",
    dailyBudget: 48,
    days: 12,
    audience: "Shoppers aged 24 to 40 who viewed gift pages in the last 60 days",
    audienceSize: 480000,
    placement: "Advantage placements",
    startLabel: "15 November 2026",
    creative: "Carousel with three bundle options and prices",
  },
  {
    id: 8,
    name: "Sample Webinar Registration",
    objective: "Leads",
    status: "Draft",
    dailyBudget: 16,
    days: 9,
    audience: "Freelancers and agency staff interested in client growth",
    audienceSize: 390000,
    placement: "Feed and Stories",
    startLabel: "18 January 2027",
    creative: "Speaker video with date, topic and seat limit",
  },
  {
    id: 9,
    name: "Sample Store Visit Reminder",
    objective: "Traffic",
    status: "Paused",
    dailyBudget: 14,
    days: 18,
    audience: "People within 8 kilometres who engaged with the page",
    audienceSize: 160000,
    placement: "Advantage placements",
    startLabel: "25 November 2026",
    creative: "Map friendly image with opening hours and directions",
  },
];

export type Estimate = {
  totalBudget: number;
  impressions: number;
  reach: number;
  clicks: number;
  landingViews: number;
  results: number;
  costPerClick: number;
  costPerResult: number;
  frequency: number;
};

export function estimate(
  input: Pick<Campaign, "objective" | "dailyBudget" | "days">,
  scale: ScenarioScale = { budget: 1, cpm: 1, clickRate: 1, resultRate: 1 },
): Estimate {
  const rule = assumptions[input.objective];
  const totalBudget = input.dailyBudget * scale.budget * input.days;
  const impressions = Math.round((totalBudget / (rule.cpm * scale.cpm)) * 1000);
  const reach = Math.round(impressions * 0.72);
  const clicks = Math.round(impressions * rule.clickRate * scale.clickRate);
  const landingViews = Math.round(clicks * rule.landingRate);
  const results = Math.max(1, Math.round(landingViews * rule.resultRate * scale.resultRate));
  return {
    totalBudget,
    impressions,
    reach,
    clicks,
    landingViews,
    results,
    costPerClick: clicks > 0 ? totalBudget / clicks : 0,
    costPerResult: totalBudget / results,
    frequency: reach > 0 ? impressions / reach : 0,
  };
}

export function money(value: number): string {
  const digits = value >= 100 ? 0 : 2;
  return "$" + value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function compact(value: number): string {
  if (value >= 1000000) return (value / 1000000).toFixed(2) + "M";
  if (value >= 1000) return (value / 1000).toFixed(1) + "K";
  return String(Math.round(value));
}

export type ScenarioScale = { budget: number; cpm: number; clickRate: number; resultRate: number };
export type Scenario = { name: string; summary: string; scale: ScenarioScale };

export const scenarios: Scenario[] = [
  {
    name: "Careful",
    summary: "Lower spend with softer response while you test the creative.",
    scale: { budget: 0.65, cpm: 1.15, clickRate: 0.85, resultRate: 0.85 },
  },
  {
    name: "Base plan",
    summary: "The sample assumptions exactly as stated on this page.",
    scale: { budget: 1, cpm: 1, clickRate: 1, resultRate: 1 },
  },
  {
    name: "Growth push",
    summary: "Higher spend with stronger response from proven creative.",
    scale: { budget: 1.7, cpm: 0.94, clickRate: 1.12, resultRate: 1.08 },
  },
];
