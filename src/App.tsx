import { useEffect, useMemo, useState } from "react";

type Objective = "Sales" | "Leads" | "Traffic" | "Engagement" | "Awareness";
type Status = "Active" | "Paused" | "Draft";
type Campaign = {
  id: number;
  name: string;
  objective: Objective;
  dailyBudget: number;
  days: number;
  audience: string;
  status: Status;
};

const sampleCampaigns: Campaign[] = [
  { id: 1, name: "Sample Spring Sale", objective: "Sales", dailyBudget: 25, days: 14, audience: "Women aged 25 to 44 interested in skincare", status: "Active" },
  { id: 2, name: "Sample Course Leads", objective: "Leads", dailyBudget: 18, days: 21, audience: "Professionals aged 28 to 45 interested in marketing", status: "Active" },
  { id: 3, name: "Sample Blog Traffic", objective: "Traffic", dailyBudget: 10, days: 30, audience: "Readers interested in small business growth", status: "Paused" },
  { id: 4, name: "Sample Product Launch", objective: "Awareness", dailyBudget: 40, days: 10, audience: "Broad audience in Dhaka and Chattogram", status: "Draft" },
  { id: 5, name: "Sample Community Posts", objective: "Engagement", dailyBudget: 8, days: 20, audience: "Followers and people who visited the page", status: "Paused" },
];

const assumptions: Record<Objective, { cpm: number; clickRate: number; resultRate: number; resultName: string }> = {
  Sales: { cpm: 9, clickRate: 0.014, resultRate: 0.035, resultName: "purchases" },
  Leads: { cpm: 11, clickRate: 0.011, resultRate: 0.09, resultName: "leads" },
  Traffic: { cpm: 6, clickRate: 0.02, resultRate: 0.65, resultName: "landing page views" },
  Engagement: { cpm: 4, clickRate: 0.03, resultRate: 0.4, resultName: "engagements" },
  Awareness: { cpm: 5, clickRate: 0.006, resultRate: 0.8, resultName: "people reached with recall" },
};

const storageKey = "metaAdsCampaignPlannerV1";

function loadCampaigns(): Campaign[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Campaign[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    return sampleCampaigns;
  }
  return sampleCampaigns;
}

function money(value: number): string {
  return "$" + value.toLocaleString(undefined, { maximumFractionDigits: value >= 100 ? 0 : 2, minimumFractionDigits: value >= 100 ? 0 : 2 });
}

function estimate(campaign: Pick<Campaign, "objective" | "dailyBudget" | "days">) {
  const rule = assumptions[campaign.objective];
  const totalBudget = campaign.dailyBudget * campaign.days;
  const impressions = Math.round((totalBudget / rule.cpm) * 1000);
  const reach = Math.round(impressions * 0.72);
  const clicks = Math.round(impressions * rule.clickRate);
  const results = Math.max(1, Math.round(clicks * rule.resultRate));
  const costPerResult = totalBudget / results;
  const costPerClick = clicks > 0 ? totalBudget / clicks : 0;
  return { totalBudget, impressions, reach, clicks, results, costPerResult, costPerClick, resultName: rule.resultName };
}

const emptyForm = { name: "", objective: "Sales" as Objective, dailyBudget: "20", days: "14", audience: "", status: "Draft" as Status };

export default function App() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(loadCampaigns);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [objectiveFilter, setObjectiveFilter] = useState("All objectives");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [calculator, setCalculator] = useState({ objective: "Sales" as Objective, dailyBudget: 25, days: 14 });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(campaigns));
  }, [campaigns]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campaigns.filter((campaign) => {
      const matchesStatus = statusFilter === "All statuses" || campaign.status === statusFilter;
      const matchesObjective = objectiveFilter === "All objectives" || campaign.objective === objectiveFilter;
      const matchesQuery = q.length === 0 || campaign.name.toLowerCase().includes(q) || campaign.audience.toLowerCase().includes(q);
      return matchesStatus && matchesObjective && matchesQuery;
    });
  }, [campaigns, statusFilter, objectiveFilter, query]);

  const activeCampaigns = campaigns.filter((c) => c.status === "Active");
  const totalPlanned = campaigns.reduce((sum, c) => sum + c.dailyBudget * c.days, 0);
  const activeDaily = activeCampaigns.reduce((sum, c) => sum + c.dailyBudget, 0);
  const totalReach = campaigns.reduce((sum, c) => sum + estimate(c).reach, 0);
  const calc = estimate(calculator);
  const maxBudget = Math.max(1, ...campaigns.map((c) => c.dailyBudget * c.days));

  function validate(): string[] {
    const next: string[] = [];
    const dailyBudget = Number(form.dailyBudget);
    const days = Number(form.days);
    if (form.name.trim().length < 4) next.push("Enter a campaign name with at least four characters.");
    if (!Number.isFinite(dailyBudget) || dailyBudget < 1 || dailyBudget > 10000) next.push("Enter a daily budget between 1 and 10000 dollars.");
    if (!Number.isInteger(days) || days < 1 || days > 180) next.push("Enter a duration between 1 and 180 whole days.");
    if (form.audience.trim().length < 10) next.push("Describe the audience in at least ten characters so the plan stays clear.");
    return next;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    const values = {
      name: form.name.trim(),
      objective: form.objective,
      dailyBudget: Number(form.dailyBudget),
      days: Number(form.days),
      audience: form.audience.trim(),
      status: form.status,
    };
    if (editingId !== null) {
      setCampaigns((current) => current.map((c) => (c.id === editingId ? { ...c, ...values } : c)));
      setNotice("Campaign updated and saved in this browser.");
    } else {
      setCampaigns((current) => [{ id: Date.now(), ...values }, ...current]);
      setNotice("Campaign created and saved in this browser.");
    }
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(campaign: Campaign) {
    setEditingId(campaign.id);
    setForm({
      name: campaign.name,
      objective: campaign.objective,
      dailyBudget: String(campaign.dailyBudget),
      days: String(campaign.days),
      audience: campaign.audience,
      status: campaign.status,
    });
    setErrors([]);
    setNotice("Editing " + campaign.name + ". Change the form and save when ready.");
  }

  function removeCampaign(id: number) {
    setCampaigns((current) => current.filter((c) => c.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setForm(emptyForm);
    }
    setNotice("Campaign deleted from your saved list.");
  }

  function toggleStatus(campaign: Campaign) {
    const nextStatus: Status = campaign.status === "Active" ? "Paused" : "Active";
    setCampaigns((current) => current.map((c) => (c.id === campaign.id ? { ...c, status: nextStatus } : c)));
  }

  function resetSample() {
    setCampaigns(sampleCampaigns);
    setEditingId(null);
    setForm(emptyForm);
    setNotice("Sample campaigns restored.");
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfolio project by Ibrahim Khalil Ullah</p>
          <h1>Meta Ads Campaign Planner</h1>
          <p className="lede">
            Plan budgets before you spend. Compare objectives, estimate reach and clicks from clear sample assumptions,
            and keep every campaign organised in one place.
          </p>
          <div className="heroActions">
            <span className="pill">Sample data only</span>
            <span className="pill light">Estimates are not a promise of results</span>
            <button className="ghostButton" onClick={resetSample}>Restore sample data</button>
          </div>
        </div>
        <div className="heroCard">
          <span>Planned sample spend</span>
          <strong>{money(totalPlanned)}</strong>
          <p>Across {campaigns.length} campaigns in your saved plan.</p>
          <div className="heroMini">
            <div><small>Active daily budget</small><b>{money(activeDaily)}</b></div>
            <div><small>Estimated reach</small><b>{totalReach.toLocaleString()}</b></div>
          </div>
        </div>
      </header>

      <section className="stats">
        <article className="statCard"><span>All campaigns</span><strong>{campaigns.length}</strong><small>{activeCampaigns.length} active right now</small></article>
        <article className="statCard"><span>Paused</span><strong>{campaigns.filter((c) => c.status === "Paused").length}</strong><small>Ready to restart when needed</small></article>
        <article className="statCard"><span>Drafts</span><strong>{campaigns.filter((c) => c.status === "Draft").length}</strong><small>Still being planned</small></article>
        <article className="statCard"><span>Average daily budget</span><strong>{campaigns.length ? money(campaigns.reduce((s, c) => s + c.dailyBudget, 0) / campaigns.length) : money(0)}</strong><small>Across the saved plan</small></article>
      </section>

      {notice ? <p className="notice" role="status">{notice}</p> : null}

      <main className="layout">
        <section className="panel calculator">
          <h2>Budget calculator</h2>
          <p className="muted">Move the controls and watch the estimate update. The sample assumptions are stated below so the maths stays honest and easy to check.</p>
          <label>
            Objective
            <select value={calculator.objective} onChange={(e) => setCalculator({ ...calculator, objective: e.target.value as Objective })}>
              <option>Sales</option><option>Leads</option><option>Traffic</option><option>Engagement</option><option>Awareness</option>
            </select>
          </label>
          <label>
            Daily budget: {money(calculator.dailyBudget)}
            <input type="range" min="5" max="200" step="5" value={calculator.dailyBudget} onChange={(e) => setCalculator({ ...calculator, dailyBudget: Number(e.target.value) })} />
          </label>
          <label>
            Duration: {calculator.days} days
            <input type="range" min="3" max="60" step="1" value={calculator.days} onChange={(e) => setCalculator({ ...calculator, days: Number(e.target.value) })} />
          </label>
          <div className="calcGrid">
            <div><span>Total budget</span><strong>{money(calc.totalBudget)}</strong></div>
            <div><span>Estimated reach</span><strong>{calc.reach.toLocaleString()}</strong></div>
            <div><span>Estimated clicks</span><strong>{calc.clicks.toLocaleString()}</strong></div>
            <div><span>Estimated {calc.resultName}</span><strong>{calc.results.toLocaleString()}</strong></div>
            <div><span>Cost per result</span><strong>{money(calc.costPerResult)}</strong></div>
            <div><span>Cost per click</span><strong>{money(calc.costPerClick)}</strong></div>
          </div>
          <div className="assumptions">
            <h3>Sample assumptions for {calculator.objective}</h3>
            <ol>
              <li>Cost per one thousand impressions is {money(assumptions[calculator.objective].cpm)}.</li>
              <li>Click rate is {(assumptions[calculator.objective].clickRate * 100).toFixed(1)} percent of impressions.</li>
              <li>Result rate is {(assumptions[calculator.objective].resultRate * 100).toFixed(1)} percent of clicks.</li>
              <li>Reach is estimated at 72 percent of impressions to allow for repeat views.</li>
            </ol>
            <p>Real campaigns vary by audience, creative, season, and competition. Use this planner to compare options, then judge live results in Ads Manager.</p>
          </div>
        </section>

        <section className="panel formPanel">
          <h2>{editingId !== null ? "Edit campaign" : "Create campaign"}</h2>
          <p className="muted">Your campaigns are saved in this browser with localStorage, so they stay here when you return.</p>
          <form onSubmit={submit} noValidate>
            <label>Campaign name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Example: Sample Summer Offer" /></label>
            <div className="twoCol">
              <label>Objective
                <select value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value as Objective })}>
                  <option>Sales</option><option>Leads</option><option>Traffic</option><option>Engagement</option><option>Awareness</option>
                </select>
              </label>
              <label>Status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
                  <option>Active</option><option>Paused</option><option>Draft</option>
                </select>
              </label>
            </div>
            <div className="twoCol">
              <label>Daily budget in dollars<input type="number" min="0" value={form.dailyBudget} onChange={(e) => setForm({ ...form, dailyBudget: e.target.value })} /></label>
              <label>Duration in days<input type="number" min="0" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} /></label>
            </div>
            <label>Audience description<textarea value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} placeholder="Example: Parents aged 30 to 45 interested in family health" rows={3} /></label>
            {errors.length > 0 ? (
              <div className="errors" role="alert">
                <strong>Please fix these points:</strong>
                <ol>{errors.map((error) => <li key={error}>{error}</li>)}</ol>
              </div>
            ) : null}
            <div className="formActions">
              <button className="primary" type="submit">{editingId !== null ? "Save changes" : "Create campaign"}</button>
              {editingId !== null ? <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel editing</button> : null}
            </div>
          </form>
        </section>

        <section className="panel listPanel">
          <div className="panelHead">
            <div>
              <h2>Your campaign plan</h2>
              <p>Search, filter by status or objective, then edit, pause, restart, or delete.</p>
            </div>
            <div className="controls">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or audience" aria-label="Search campaigns" />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                <option>All statuses</option><option>Active</option><option>Paused</option><option>Draft</option>
              </select>
              <select value={objectiveFilter} onChange={(e) => setObjectiveFilter(e.target.value)} aria-label="Filter by objective">
                <option>All objectives</option><option>Sales</option><option>Leads</option><option>Traffic</option><option>Engagement</option><option>Awareness</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty">
              <h3>No campaigns match your filters</h3>
              <p>Clear the search, choose all statuses and objectives, or create a new campaign with the form.</p>
              <button onClick={() => { setQuery(""); setStatusFilter("All statuses"); setObjectiveFilter("All objectives"); }}>Clear search and filters</button>
            </div>
          ) : (
            <div className="campaignGrid">
              {filtered.map((campaign) => {
                const result = estimate(campaign);
                return (
                  <article key={campaign.id} className="campaignCard">
                    <div className="cardTop">
                      <span className={"status " + campaign.status.toLowerCase()}>{campaign.status}</span>
                      <span className="objective">{campaign.objective}</span>
                    </div>
                    <h3>{campaign.name}</h3>
                    <p className="audience">{campaign.audience}</p>
                    <div className="budgetLine">
                      <span>{money(campaign.dailyBudget)} per day for {campaign.days} days</span>
                      <strong>{money(result.totalBudget)} total</strong>
                    </div>
                    <div className="bar"><span style={{ width: (result.totalBudget / maxBudget) * 100 + "%" }} /></div>
                    <dl>
                      <div><dt>Reach</dt><dd>{result.reach.toLocaleString()}</dd></div>
                      <div><dt>Clicks</dt><dd>{result.clicks.toLocaleString()}</dd></div>
                      <div><dt>Results</dt><dd>{result.results.toLocaleString()}</dd></div>
                      <div><dt>Cost per result</dt><dd>{money(result.costPerResult)}</dd></div>
                    </dl>
                    <div className="cardActions">
                      <button onClick={() => startEdit(campaign)}>Edit</button>
                      <button onClick={() => toggleStatus(campaign)}>{campaign.status === "Active" ? "Pause" : "Make active"}</button>
                      <button className="danger" onClick={() => removeCampaign(campaign.id)}>Delete</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>Built by Ibrahim Khalil Ullah as an honest portfolio project. Campaign names, audiences, budgets, and estimates are sample data created for demonstration.</p>
      </footer>
    </div>
  );
}
