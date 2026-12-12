import { useEffect, useMemo, useState } from "react";
import {
  assumptions,
  compact,
  estimate,
  money,
  objectives,
  placements,
  scenarios,
  sampleCampaigns,
  statuses,
  type Campaign,
  type Objective,
  type Placement,
  type Status,
} from "./data";
import { HowItWorks } from "./journey";

type SavedPlan = { id: number; name: string; savedLabel: string; campaigns: Campaign[] };

const campaignKey = "metaAdsCampaignPlannerV2";
const planKey = "metaAdsSavedPlansV2";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
  return fallback;
}

const emptyForm = {
  name: "",
  objective: "Sales" as Objective,
  status: "Draft" as Status,
  dailyBudget: "25",
  days: "14",
  audience: "",
  audienceSize: "500000",
  placement: "Feed and Stories" as Placement,
  startLabel: "12 January 2027",
  creative: "",
};

export default function App() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(() => load(campaignKey, sampleCampaigns));
  const [plans, setPlans] = useState<SavedPlan[]>(() => load(planKey, []));
  const [selectedId, setSelectedId] = useState<number>(sampleCampaigns[0].id);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [objectiveFilter, setObjectiveFilter] = useState("All objectives");
  const [sortBy, setSortBy] = useState("budget");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [touched, setTouched] = useState<Partial<Record<keyof typeof emptyForm, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [confirmCampaignId, setConfirmCampaignId] = useState<number | null>(null);
  const [confirmPlanId, setConfirmPlanId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [planName, setPlanName] = useState("");
  const [selectedScenario, setSelectedScenario] = useState("Base plan");

  useEffect(() => {
    localStorage.setItem(campaignKey, JSON.stringify(campaigns));
  }, [campaigns]);
  useEffect(() => {
    localStorage.setItem(planKey, JSON.stringify(plans));
  }, [plans]);

  const selected = campaigns.find((item) => item.id === selectedId) ?? campaigns[0];
  const totals = useMemo(() => {
    const rows = campaigns.map((item) => estimate(item));
    return {
      budget: rows.reduce((sum, row) => sum + row.totalBudget, 0),
      impressions: rows.reduce((sum, row) => sum + row.impressions, 0),
      clicks: rows.reduce((sum, row) => sum + row.clicks, 0),
      results: rows.reduce((sum, row) => sum + row.results, 0),
      active: campaigns.filter((item) => item.status === "Active").length,
      activeDaily: campaigns
        .filter((item) => item.status === "Active")
        .reduce((sum, item) => sum + item.dailyBudget, 0),
    };
  }, [campaigns]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    const rows = campaigns.filter((item) => {
      const statusOk = statusFilter === "All statuses" || item.status === statusFilter;
      const objectiveOk = objectiveFilter === "All objectives" || item.objective === objectiveFilter;
      const textOk =
        text.length === 0 ||
        item.name.toLowerCase().includes(text) ||
        item.audience.toLowerCase().includes(text) ||
        item.creative.toLowerCase().includes(text);
      return statusOk && objectiveOk && textOk;
    });
    return [...rows].sort((a, b) => {
      if (sortBy === "results") return estimate(b).results - estimate(a).results;
      if (sortBy === "daily") return b.dailyBudget - a.dailyBudget;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return estimate(b).totalBudget - estimate(a).totalBudget;
    });
  }, [campaigns, query, statusFilter, objectiveFilter, sortBy]);

  const byObjective = objectives.map((objective) => ({
    objective,
    budget: campaigns
      .filter((item) => item.objective === objective)
      .reduce((sum, item) => sum + estimate(item).totalBudget, 0),
    count: campaigns.filter((item) => item.objective === objective).length,
  }));
  const maxObjectiveBudget = Math.max(1, ...byObjective.map((row) => row.budget));
  const selectedEstimate = selected ? estimate(selected) : null;
  const funnel = selectedEstimate
    ? [
        { label: "Impressions", value: selectedEstimate.impressions, note: "Times the ad may be shown" },
        { label: "People reached", value: selectedEstimate.reach, note: "Estimated unique people" },
        { label: "Link clicks", value: selectedEstimate.clicks, note: "People who tap through" },
        { label: "Landing views", value: selectedEstimate.landingViews, note: "Pages that finish loading" },
        {
          label: "Estimated " + (selected ? assumptions[selected.objective].resultName : "results"),
          value: selectedEstimate.results,
          note: "The outcome this objective is built for",
        },
      ]
    : [];

  function fieldErrors(): Partial<Record<keyof typeof emptyForm, string>> {
    const next: Partial<Record<keyof typeof emptyForm, string>> = {};
    if (form.name.trim().length < 5) next.name = "Enter a campaign name with at least five characters.";
    const daily = Number(form.dailyBudget);
    const days = Number(form.days);
    const size = Number(form.audienceSize);
    if (!Number.isFinite(daily) || daily < 1 || daily > 10000)
      next.dailyBudget = "Enter a daily budget between 1 and 10000 dollars.";
    if (!Number.isInteger(days) || days < 1 || days > 180) next.days = "Enter a duration between 1 and 180 whole days.";
    if (form.audience.trim().length < 12) next.audience = "Describe the audience in at least twelve characters.";
    if (!Number.isFinite(size) || size < 1000) next.audienceSize = "Enter an audience size of at least 1000 people.";
    if (form.creative.trim().length < 10) next.creative = "Describe the creative idea in at least ten characters.";
    if (form.startLabel.trim().length < 6) next.startLabel = "Enter a start date label such as 12 January 2027.";
    return next;
  }

  const currentFieldErrors = fieldErrors();
  const visibleFieldErrors = Object.fromEntries(
    Object.entries(currentFieldErrors).filter(([field]) => submitAttempted || touched[field as keyof typeof emptyForm]),
  ) as Partial<Record<keyof typeof emptyForm, string>>;

  function markTouched(field: keyof typeof emptyForm) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function renderFieldError(field: keyof typeof emptyForm) {
    const message = visibleFieldErrors[field];
    if (!message) return null;
    return (
      <span className="fieldError" id={`campaignError-${field}`} role="alert">
        {message}
      </span>
    );
  }

  function fieldDescribedBy(field: keyof typeof emptyForm, hintId?: string) {
    if (visibleFieldErrors[field]) return `campaignError-${field}`;
    return hintId;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors = fieldErrors();
    setSubmitAttempted(true);
    const firstField = Object.keys(nextErrors)[0] as keyof typeof emptyForm | undefined;
    if (firstField) {
      document.getElementById(`campaignField-${firstField}`)?.focus();
      return;
    }
    const values = {
      name: form.name.trim(),
      objective: form.objective,
      status: form.status,
      dailyBudget: Number(form.dailyBudget),
      days: Number(form.days),
      audience: form.audience.trim(),
      audienceSize: Number(form.audienceSize),
      placement: form.placement,
      startLabel: form.startLabel.trim(),
      creative: form.creative.trim(),
    };
    if (editingId !== null) {
      setCampaigns((current) => current.map((item) => (item.id === editingId ? { ...item, ...values } : item)));
      setSelectedId(editingId);
      setNotice("Campaign updated. The funnel and scenarios now use the new numbers.");
    } else {
      const id = Date.now();
      setCampaigns((current) => [{ id, ...values }, ...current]);
      setSelectedId(id);
      setNotice("Campaign created and selected for the funnel and scenario view.");
    }
    setForm(emptyForm);
    setEditingId(null);
    setTouched({});
    setSubmitAttempted(false);
  }

  function startEdit(item: Campaign) {
    setEditingId(item.id);
    setSelectedId(item.id);
    setForm({
      name: item.name,
      objective: item.objective,
      status: item.status,
      dailyBudget: String(item.dailyBudget),
      days: String(item.days),
      audience: item.audience,
      audienceSize: String(item.audienceSize),
      placement: item.placement,
      startLabel: item.startLabel,
      creative: item.creative,
    });
    setTouched({});
    setSubmitAttempted(false);
    document.getElementById("campaignForm")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function removeCampaign(item: Campaign) {
    setCampaigns((current) => current.filter((row) => row.id !== item.id));
    if (editingId === item.id) {
      setEditingId(null);
      setForm(emptyForm);
    }
    setConfirmCampaignId(null);
    setNotice(item.name + " was deleted from your saved plan.");
  }

  function savePlan() {
    const name =
      planName.trim() ||
      "Plan saved on " + new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    setPlans((current) => [
      {
        id: Date.now(),
        name,
        savedLabel: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        campaigns,
      },
      ...current,
    ]);
    setPlanName("");
    setNotice("Saved plan stored in this browser as " + name + ".");
  }

  function loadPlan(plan: SavedPlan) {
    setCampaigns(plan.campaigns);
    setSelectedId(plan.campaigns[0]?.id ?? 0);
    setNotice("Loaded the saved plan called " + plan.name + ".");
  }

  function clearLibraryFilters() {
    setQuery("");
    setStatusFilter("All statuses");
    setObjectiveFilter("All objectives");
  }

  const libraryChips: { label: string; clear: () => void }[] = [
    ...(query.trim() !== "" ? [{ label: `Search: ${query.trim()}`, clear: () => setQuery("") }] : []),
    ...(statusFilter !== "All statuses"
      ? [{ label: `Status: ${statusFilter}`, clear: () => setStatusFilter("All statuses") }]
      : []),
    ...(objectiveFilter !== "All objectives"
      ? [{ label: `Objective: ${objectiveFilter}`, clear: () => setObjectiveFilter("All objectives") }]
      : []),
  ];

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfolio project by Ibrahim Khalil Ullah</p>
          <h1>Meta Ads Campaign Planner</h1>
          <p className="lede">
            Plan the spend before it leaves your account. Shape each campaign, see the full funnel, and compare three
            budget scenarios side by side with every sample assumption stated in the open.
          </p>
          <div className="heroActions">
            <span className="pill">Sample data only</span>
            <span className="pill light">Estimates are not a promise of results</span>
            <button
              className="ghost"
              onClick={() => {
                setCampaigns(sampleCampaigns);
                setSelectedId(sampleCampaigns[0].id);
                setNotice("Sample campaigns restored.");
              }}
            >
              Restore sample data
            </button>
          </div>
          <p className="sampleNote">
            Small honesty note: every campaign, audience and budget on this page is sample data built for this portfolio
            project in December 2026.
          </p>
        </div>
        <aside className="heroCard" aria-label="Plan summary">
          <span>Total planned sample spend</span>
          <strong>{money(totals.budget)}</strong>
          <p>
            Across {campaigns.length} campaigns, with {totals.active} active at {money(totals.activeDaily)} per day.
          </p>
          <div className="heroMini">
            <div>
              <small>Estimated impressions</small>
              <b>{compact(totals.impressions)}</b>
            </div>
            <div>
              <small>Estimated clicks</small>
              <b>{compact(totals.clicks)}</b>
            </div>
            <div>
              <small>Estimated results</small>
              <b>{compact(totals.results)}</b>
            </div>
            <div>
              <small>Blended cost per result</small>
              <b>{totals.results ? money(totals.budget / totals.results) : money(0)}</b>
            </div>
          </div>
        </aside>
      </header>

      <HowItWorks />

      <nav className="sectionNav" aria-label="Planner sections">
        <span className="sectionNavLabel">On this page</span>
        <a href="#campaignFocus">Funnel and scenarios</a>
        <a href="#savedPlans">Saved plans</a>
        <a href="#campaignLibrary">Campaign library</a>
        <a className="sectionNavPrimary" href="#campaignForm">
          Create campaign
        </a>
      </nav>

      <section className="stats" aria-label="Computed summary">
        <article className="statCard">
          <span>Active campaigns</span>
          <strong>{totals.active}</strong>
          <small>{campaigns.filter((item) => item.status === "Draft").length} drafts still being shaped</small>
        </article>
        <article className="statCard">
          <span>Average daily budget</span>
          <strong>
            {campaigns.length
              ? money(campaigns.reduce((sum, item) => sum + item.dailyBudget, 0) / campaigns.length)
              : money(0)}
          </strong>
          <small>Computed from every saved campaign</small>
        </article>
        <article className="statCard">
          <span>Paused or completed</span>
          <strong>{campaigns.filter((item) => item.status === "Paused" || item.status === "Completed").length}</strong>
          <small>Kept for learning and reuse</small>
        </article>
        <article className="statCard">
          <span>Saved plans</span>
          <strong>{plans.length}</strong>
          <small>Stored in this browser only</small>
        </article>
      </section>

      {notice ? (
        <div className="toast" role="status">
          <p>{notice}</p>
          <button type="button" onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      {selected && selectedEstimate ? (
        <section className="panel focusPanel anchorSection" id="campaignFocus">
          <div className="panelHead">
            <div>
              <p className="kicker">Campaign in focus</p>
              <h2>{selected.name}</h2>
              <p>
                {selected.objective} objective. {money(selected.dailyBudget)} per day for {selected.days} days from{" "}
                {selected.startLabel}. Audience of about {compact(selected.audienceSize)} people on {selected.placement}
                .
              </p>
            </div>
            <label className="focusPicker">
              Choose campaign
              <select value={selected.id} onChange={(event) => setSelectedId(Number(event.target.value))}>
                {campaigns.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="focusGrid">
            <div className="funnelBox">
              <h3>Estimated funnel</h3>
              <p className="muted">
                Drawn from the sample assumptions below. Each step shows its share of impressions.
              </p>
              <div className="funnel">
                {funnel.map((step, index) => {
                  const share = funnel[0].value ? step.value / funnel[0].value : 0;
                  const width = Math.max(16, Math.pow(share, 0.42) * 100);
                  return (
                    <div className="funnelRow" key={step.label}>
                      <div className="funnelBar" style={{ width: width + "%", opacity: 1 - index * 0.13 }}>
                        <span>{step.label}</span>
                        <strong>{step.value.toLocaleString("en-US")}</strong>
                      </div>
                      <small>
                        {step.note}. {(share * 100).toFixed(share < 0.01 ? 2 : 1)} percent of impressions.
                      </small>
                    </div>
                  );
                })}
              </div>
              <div className="assumptionBox">
                <h4>Sample assumptions for {selected.objective}</h4>
                <ol>
                  <li>Cost per one thousand impressions is {money(assumptions[selected.objective].cpm)}.</li>
                  <li>
                    Click rate is {(assumptions[selected.objective].clickRate * 100).toFixed(1)} percent of impressions.
                  </li>
                  <li>
                    Landing view rate is {(assumptions[selected.objective].landingRate * 100).toFixed(0)} percent of
                    clicks.
                  </li>
                  <li>
                    Result rate is {(assumptions[selected.objective].resultRate * 100).toFixed(1)} percent of landing
                    views.
                  </li>
                  <li>
                    Reach is estimated at 72 percent of impressions, giving a frequency near{" "}
                    {selectedEstimate.frequency.toFixed(2)}.
                  </li>
                </ol>
                <p>
                  {assumptions[selected.objective].note} Real results vary with creative, audience, season and
                  competition.
                </p>
              </div>
            </div>

            <div>
              <h3>Budget scenarios side by side</h3>
              <p className="muted">
                The same campaign at three levels of spend and response, so the trade off is easy to see.
              </p>
              <div className="scenarioGrid">
                {scenarios.map((scenario) => {
                  const row = estimate(selected, scenario.scale);
                  return (
                    <article
                      className={scenario.name === selectedScenario ? "scenario featured" : "scenario"}
                      key={scenario.name}
                    >
                      <span>{scenario.name}</span>
                      <strong>{money(row.totalBudget)}</strong>
                      <p>{scenario.summary}</p>
                      <button
                        type="button"
                        className="scenarioSelect"
                        aria-pressed={scenario.name === selectedScenario}
                        onClick={() => setSelectedScenario(scenario.name)}
                      >
                        {scenario.name === selectedScenario ? "Selected scenario" : "Select this scenario"}
                      </button>
                      <dl>
                        <div>
                          <dt>Impressions</dt>
                          <dd>{compact(row.impressions)}</dd>
                        </div>
                        <div>
                          <dt>Clicks</dt>
                          <dd>{compact(row.clicks)}</dd>
                        </div>
                        <div>
                          <dt>{assumptions[selected.objective].resultName}</dt>
                          <dd>{row.results.toLocaleString("en-US")}</dd>
                        </div>
                        <div>
                          <dt>Cost per result</dt>
                          <dd>{money(row.costPerResult)}</dd>
                        </div>
                        <div>
                          <dt>Cost per click</dt>
                          <dd>{money(row.costPerClick)}</dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </div>
              <div className="objectiveChart">
                <h3>Planned budget by objective</h3>
                {byObjective.map((row) => (
                  <div className="chartRow" key={row.objective}>
                    <span>
                      {row.objective} <small>({row.count})</small>
                    </span>
                    <div className="chartTrack">
                      <i style={{ width: (row.budget / maxObjectiveBudget) * 100 + "%" }} />
                    </div>
                    <strong>{money(row.budget)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="panel empty anchorSection" id="campaignFocus">
          <h2>No campaigns yet</h2>
          <p>Create your first campaign with the form below and the funnel will appear here.</p>
        </section>
      )}

      <main className="layout">
        <section className="panel anchorSection" id="campaignForm">
          <h2>{editingId !== null ? "Edit campaign" : "Create campaign"}</h2>
          <p className="muted">
            Saved in this browser with localStorage. Nothing is sent to Meta and no real ad account is touched.
          </p>
          <form onSubmit={submit} noValidate>
            <label>
              Campaign name
              <input
                id="campaignField-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                onBlur={() => markTouched("name")}
                placeholder="Example: Sample Summer Offer"
                aria-invalid={Boolean(visibleFieldErrors.name)}
                aria-describedby={fieldDescribedBy("name", "campaignHint-name")}
              />
              {renderFieldError("name") ?? (
                <span className="fieldHint" id="campaignHint-name">
                  At least five characters. Make it easy to recognise later.
                </span>
              )}
            </label>
            <div className="twoCol">
              <label>
                Objective
                <select
                  value={form.objective}
                  onChange={(event) => setForm({ ...form, objective: event.target.value as Objective })}
                >
                  {objectives.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value as Status })}
                >
                  {statuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="twoCol">
              <label>
                Daily budget in dollars
                <input
                  id="campaignField-dailyBudget"
                  type="number"
                  min="0"
                  value={form.dailyBudget}
                  onChange={(event) => setForm({ ...form, dailyBudget: event.target.value })}
                  onBlur={() => markTouched("dailyBudget")}
                  aria-invalid={Boolean(visibleFieldErrors.dailyBudget)}
                  aria-describedby={fieldDescribedBy("dailyBudget", "campaignHint-dailyBudget")}
                />
                {renderFieldError("dailyBudget") ?? (
                  <span className="fieldHint" id="campaignHint-dailyBudget">
                    Total spend is the daily budget multiplied by the duration.
                  </span>
                )}
              </label>
              <label>
                Duration in days
                <input
                  id="campaignField-days"
                  type="number"
                  min="0"
                  value={form.days}
                  onChange={(event) => setForm({ ...form, days: event.target.value })}
                  onBlur={() => markTouched("days")}
                  aria-invalid={Boolean(visibleFieldErrors.days)}
                  aria-describedby={fieldDescribedBy("days", "campaignHint-days")}
                />
                {renderFieldError("days") ?? (
                  <span className="fieldHint" id="campaignHint-days">
                    Whole days, from 1 to 180.
                  </span>
                )}
              </label>
            </div>
            <div className="twoCol">
              <label>
                Audience size
                <input
                  id="campaignField-audienceSize"
                  type="number"
                  min="0"
                  value={form.audienceSize}
                  onChange={(event) => setForm({ ...form, audienceSize: event.target.value })}
                  onBlur={() => markTouched("audienceSize")}
                  aria-invalid={Boolean(visibleFieldErrors.audienceSize)}
                  aria-describedby={fieldDescribedBy("audienceSize", "campaignHint-audienceSize")}
                />
                {renderFieldError("audienceSize") ?? (
                  <span className="fieldHint" id="campaignHint-audienceSize">
                    At least 1000 people.
                  </span>
                )}
              </label>
              <label>
                Placement
                <select
                  value={form.placement}
                  onChange={(event) => setForm({ ...form, placement: event.target.value as Placement })}
                >
                  {placements.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Start date label
              <input
                id="campaignField-startLabel"
                value={form.startLabel}
                onChange={(event) => setForm({ ...form, startLabel: event.target.value })}
                onBlur={() => markTouched("startLabel")}
                placeholder="Example: 12 January 2027"
                aria-invalid={Boolean(visibleFieldErrors.startLabel)}
                aria-describedby={fieldDescribedBy("startLabel")}
              />
              {renderFieldError("startLabel")}
            </label>
            <label>
              Audience description
              <textarea
                id="campaignField-audience"
                rows={3}
                value={form.audience}
                onChange={(event) => setForm({ ...form, audience: event.target.value })}
                onBlur={() => markTouched("audience")}
                placeholder="Example: Parents aged 30 to 45 interested in family health"
                aria-invalid={Boolean(visibleFieldErrors.audience)}
                aria-describedby={fieldDescribedBy("audience", "campaignHint-audience")}
              />
              {renderFieldError("audience") ?? (
                <span className="fieldHint" id="campaignHint-audience">
                  Say who they are and what they care about, in at least twelve characters.
                </span>
              )}
            </label>
            <label>
              Creative idea
              <textarea
                id="campaignField-creative"
                rows={2}
                value={form.creative}
                onChange={(event) => setForm({ ...form, creative: event.target.value })}
                onBlur={() => markTouched("creative")}
                placeholder="Example: Short video with one clear benefit and a booking call"
                aria-invalid={Boolean(visibleFieldErrors.creative)}
                aria-describedby={fieldDescribedBy("creative", "campaignHint-creative")}
              />
              {renderFieldError("creative") ?? (
                <span className="fieldHint" id="campaignHint-creative">
                  One clear benefit works best. At least ten characters.
                </span>
              )}
            </label>
            {submitAttempted && Object.keys(currentFieldErrors).length > 0 ? (
              <div className="errors" role="alert">
                <strong>Please fix the fields marked above, then save again.</strong>
              </div>
            ) : null}
            <div className="actions">
              <button className="primary" type="submit">
                {editingId !== null ? "Save changes" : "Create campaign"}
              </button>
              {editingId !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyForm);
                    setTouched({});
                    setSubmitAttempted(false);
                  }}
                >
                  Cancel editing
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="panel anchorSection" id="savedPlans">
          <h2>Saved plans</h2>
          <p className="muted">
            Snapshot the whole campaign list under a name, then load it again whenever you want to compare.
          </p>
          <div className="savePlanRow">
            <input
              value={planName}
              onChange={(event) => setPlanName(event.target.value)}
              placeholder="Plan name, for example January test plan"
              aria-label="Saved plan name"
            />
            <button className="primary" onClick={savePlan}>
              Save current plan
            </button>
          </div>
          {plans.length === 0 ? (
            <div className="empty small">
              <h3>No saved plans yet</h3>
              <p>Your first snapshot will appear here with its campaign count and total planned spend.</p>
            </div>
          ) : (
            <div className="planList">
              {plans.map((plan) => {
                const budget = plan.campaigns.reduce((sum, item) => sum + estimate(item).totalBudget, 0);
                return (
                  <article className="planCard" key={plan.id}>
                    <div>
                      <strong>{plan.name}</strong>
                      <small>
                        Saved {plan.savedLabel}. {plan.campaigns.length} campaigns. {money(budget)} planned.
                      </small>
                    </div>
                    <div className="actions">
                      <button onClick={() => loadPlan(plan)}>Load</button>
                      {confirmPlanId === plan.id ? (
                        <span className="confirmRow">
                          <span className="confirmText">Delete this plan?</span>
                          <button
                            className="danger"
                            onClick={() => {
                              setPlans((current) => current.filter((row) => row.id !== plan.id));
                              setConfirmPlanId(null);
                              setNotice("Saved plan deleted: " + plan.name + ".");
                            }}
                          >
                            Confirm delete
                          </button>
                          <button onClick={() => setConfirmPlanId(null)}>Keep plan</button>
                        </span>
                      ) : (
                        <button className="danger" onClick={() => setConfirmPlanId(plan.id)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel listPanel anchorSection" id="campaignLibrary">
          <div className="panelHead">
            <div>
              <h2>Campaign library</h2>
              <p>Search, filter and sort the plan. Select any card to inspect its funnel and scenarios above.</p>
            </div>
            <div className="controls">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, audience or creative"
                aria-label="Search campaigns"
              />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
              >
                <option>All statuses</option>
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                value={objectiveFilter}
                onChange={(event) => setObjectiveFilter(event.target.value)}
                aria-label="Filter by objective"
              >
                <option>All objectives</option>
                {objectives.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort campaigns">
                <option value="budget">Sort by total budget</option>
                <option value="results">Sort by estimated results</option>
                <option value="daily">Sort by daily budget</option>
                <option value="name">Sort by name</option>
              </select>
            </div>
          </div>

          {libraryChips.length > 0 ? (
            <div className="filterChips" aria-label="Active library filters">
              <span className="filterChipsLabel">Active filters</span>
              {libraryChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  className="filterChip"
                  onClick={chip.clear}
                  aria-label={`Remove filter ${chip.label}`}
                >
                  {chip.label} <span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className="filterChip filterChipClear" onClick={clearLibraryFilters}>
                Clear all
              </button>
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <div className="empty">
              <h3>No campaigns match your filters</h3>
              <p>Clear the search and filters, or create a new campaign with the form above.</p>
              <button onClick={clearLibraryFilters}>Clear search and filters</button>
            </div>
          ) : (
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Status</th>
                    <th>Budget</th>
                    <th>Impressions</th>
                    <th>Clicks</th>
                    <th>Results</th>
                    <th>Cost per result</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const row = estimate(item);
                    return (
                      <tr key={item.id} className={selected?.id === item.id ? "selectedRow" : ""}>
                        <td>
                          <button className="linkButton" onClick={() => setSelectedId(item.id)}>
                            {item.name}
                          </button>
                          <small>
                            {item.objective}. {item.placement}. Starts {item.startLabel}.
                          </small>
                          <small>{item.audience}</small>
                        </td>
                        <td>
                          <span className={"status " + item.status.toLowerCase()}>{item.status}</span>
                        </td>
                        <td>
                          <strong>{money(row.totalBudget)}</strong>
                          <small>
                            {money(item.dailyBudget)} for {item.days} days
                          </small>
                        </td>
                        <td>{compact(row.impressions)}</td>
                        <td>{compact(row.clicks)}</td>
                        <td>
                          {row.results.toLocaleString("en-US")} {assumptions[item.objective].resultName}
                        </td>
                        <td>{money(row.costPerResult)}</td>
                        <td>
                          <div className="rowActions">
                            <button onClick={() => setSelectedId(item.id)}>Inspect</button>
                            <button onClick={() => startEdit(item)}>Edit</button>
                            {confirmCampaignId === item.id ? (
                              <span className="confirmRow">
                                <span className="confirmText">Delete this campaign?</span>
                                <button className="danger" onClick={() => removeCampaign(item)}>
                                  Confirm delete
                                </button>
                                <button onClick={() => setConfirmCampaignId(null)}>Keep</button>
                              </span>
                            ) : (
                              <button className="danger" onClick={() => setConfirmCampaignId(item.id)}>
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>
          Built by Ibrahim Khalil Ullah as an honest portfolio project in December 2026. Campaign names, audiences,
          budgets and estimates are sample data. Nothing here is presented as client work or a measured result.
        </p>
      </footer>
    </div>
  );
}
