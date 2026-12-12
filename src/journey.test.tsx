import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HowItWorks, journeyAudience, journeySteps } from "./journey";

describe("How it works journey", () => {
  it("renders the audience line and every numbered step", () => {
    const html = renderToStaticMarkup(<HowItWorks />);
    expect(html).toContain("How it works");
    expect(html).toContain(journeyAudience);
    expect(journeySteps.length).toBeGreaterThanOrEqual(4);
    expect(journeySteps.length).toBeLessThanOrEqual(6);
    for (const step of journeySteps) {
      expect(html).toContain(step.title);
    }
    expect(html.match(/journeyNumber/g)).toHaveLength(journeySteps.length);
    expect(html.toLowerCase()).toContain("sample");
  });
});
