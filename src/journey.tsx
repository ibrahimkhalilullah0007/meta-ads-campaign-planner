export const journeyAudience =
  "For a performance marketer planning Meta campaigns who wants to compare spend before money leaves the account.";

export const journeySteps = [
  {
    title: "Pick or create a campaign",
    text: "Start from the sample campaigns, or create your own with an objective, status, daily budget, duration, audience, placement, start date and creative idea.",
  },
  {
    title: "Read the estimated funnel",
    text: "The campaign in focus shows impressions, people reached, link clicks, landing views and the estimated result, with each step shown as a share of impressions and every sample assumption printed beside it.",
  },
  {
    title: "Compare three budget scenarios",
    text: "See the same campaign as a careful test, the base plan and a growth push, side by side with cost per click and cost per result. Select the scenario you can defend, and check planned budget by objective in the chart.",
  },
  {
    title: "Refine the campaign library",
    text: "Search the library, filter by status or objective, and sort by budget, results, daily spend or name. Inspect, edit or delete any campaign and the funnel updates with the new numbers.",
  },
  {
    title: "Save the plan",
    text: "Snapshot the whole campaign list under a name, then load or delete that saved plan later. Plans stay in this browser, and Restore sample data brings the sample campaigns back.",
  },
];

export function HowItWorks() {
  return (
    <section className="panel journeyPanel" aria-label="How it works">
      <div className="journeyHead">
        <p className="kicker">How it works</p>
        <h2>From campaign idea to a plan you can defend</h2>
        <p className="journeyAudience">{journeyAudience}</p>
      </div>
      <ol className="journeySteps">
        {journeySteps.map((step, index) => (
          <li key={step.title} className="journeyStep">
            <span className="journeyNumber" aria-hidden="true">
              {index + 1}
            </span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="journeyNote">
        Campaigns and assumptions here are sample data for planning practice. Estimates help you compare options and are
        never a promise of results.
      </p>
    </section>
  );
}
