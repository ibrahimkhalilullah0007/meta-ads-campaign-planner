# Meta Ads Campaign Planner

Plan the spend before it leaves your account. This planner helps you shape a Meta ads campaign, see the full estimated funnel, and compare three budget scenarios side by side with every sample assumption stated in the open.

Built by Ibrahim Khalil Ullah as a portfolio project in December 2026.

Live demo: https://meta-ads-campaign-planner.vercel.app

## What it does

You start with nine rich sample campaigns across sales, leads, traffic, engagement and awareness. Pick any campaign and the focus panel draws its estimated funnel from impressions through reach, clicks and landing views to the result that objective is built for. The same campaign is then priced at three levels of spend and response, so the trade off between a careful test, the base plan and a growth push is easy to defend. A chart compares planned budget by objective, and the summary header computes total spend, impressions, clicks, results and blended cost per result from the live campaign list.

## Customer journey

For a performance marketer planning Meta campaigns who wants to compare spend before money leaves the account.

1. Pick a sample campaign or create one with an objective, status, daily budget, duration, audience, placement, start date and creative idea.
2. Read the estimated funnel from impressions to people reached, link clicks, landing views and the estimated result, with every sample assumption printed beside it.
3. Compare the careful test, the base plan and the growth push side by side, select the scenario you can defend, and check planned budget by objective.
4. Refine the campaign library with search, status and objective filters and sorting, then inspect, edit or delete any campaign.
5. Save the whole campaign list as a named plan in the browser, load or delete it later, or restore the sample campaigns. Estimates are sample planning figures, never a promise of results.

## Key features

1. Dashboard summary header with numbers computed from the campaign data in code.
2. Funnel visualisation drawn in code, with each step showing its share of impressions.
3. Budget scenario comparison side by side: careful, base plan and growth push.
4. Objective based sample assumptions shown in full for the selected campaign.
5. Create, edit and delete campaigns with a validated form covering objective, status, budget, duration, audience, audience size, placement, start date and creative idea.
6. Saved plans: snapshot the whole campaign list under a name, then load or delete it later.
7. Campaign library table with search, status and objective filters, and sorting by budget, results, daily spend or name.
8. Budget by objective chart drawn with plain code and CSS.
9. Empty states with a clear next action when filters return nothing or no plans are saved.
10. Everything persists in the browser with localStorage.
11. Responsive layout with hover and focus states and no sideways scrolling on phones.

## How the estimates work

Each objective carries its own sample assumptions for cost per one thousand impressions, click rate, landing view rate and result rate. Reach is estimated at 72 percent of impressions to allow for repeat views. The scenario view scales budget and response up or down so you can see a careful case and a growth case around the base plan. These are planning assumptions for comparison only. Real campaigns vary with creative, audience, season and competition, and nothing here is a promise of results.

## Stack

1. React 18 with TypeScript.
2. Vite for local development and the production build.
3. Hand written CSS with a small design system. No chart library and no external images, fonts or API keys.
4. Browser localStorage for campaigns and saved plans.
5. ESLint and Prettier for code quality.

## How to run

1. Open a terminal in this project folder.
2. Install the packages with `npm install`.
3. Start the local site with `npm run dev` and open the address shown in the terminal.
4. Check the code with `npm run lint` and `npm run format:check`, and run the automated tests with `npm test`.
5. Create a production build with `npm run build`.
6. Preview the production build with `npm run preview`.

## Architecture

1. `src/data.ts` holds the typed domain model: campaign, objective, status, placement, assumption and scenario types, the sample campaigns, the per objective assumptions and the pure estimate function. All summary numbers on the page are computed from this model at render time, never typed in by hand.
2. `src/App.tsx` holds the interface and state: campaign list, saved plans, filters, sorting, the focus campaign, the funnel, the scenario comparison and the validated form. State persists to localStorage under versioned keys.
3. `src/data.test.ts` holds the automated tests for the estimate maths, funnel ordering, scenario ordering and sample data integrity.
4. `src/styles.css` holds a small hand written design system with colour variables, cards, table, funnel and chart styles, hover and focus states, and responsive breakpoints.

Key decisions: the estimate logic is a pure function with no interface code, so it can be unit tested and reused. Assumptions live beside the objective they belong to and are printed on the page, so any number can be traced back to its inputs. Scenarios are data, not hard coded panels, so a fourth scenario is one new entry. No chart library is used: the funnel and budget chart are drawn with CSS widths computed from the data, which keeps the bundle light.

Honest limitations: this is a planning tool with sample data, not a connection to a real ad account. There is no authentication, no hosted database and no live Ads Manager data, and estimates cannot predict real auction results. A production version would add account sign in, a hosted database for shared plans, server side storage with backups, and a read only connection to real campaign data so plans could be compared with actual delivery.

## Tests

Run the automated tests with `npm test`. The suite covers the full funnel calculation against the stated assumptions, funnel step ordering for every sample campaign, budget scaling, objective differences, scenario ordering, base plan equivalence, sample data integrity and number formatting.

## Honest sample data note

Every campaign name, audience, budget, date and estimate in this project is sample data created for demonstration in December 2026. Nothing here is presented as client work, employer work or a measured result, and no real ad account is connected.
