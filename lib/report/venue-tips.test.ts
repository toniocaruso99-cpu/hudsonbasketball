import { describe, expect, it, vi } from "vitest";
import { keepVenueTipsOnly } from "./venue-tips";

const report = { communityNotes: "Park behind the gym. Their coach yells a lot.", rawNotes: "Good game." };

describe("pre-game notes only cover the venue and table", () => {
  it("publishes allowed tips and keeps the rest for assigners", async () => {
    const r = await keepVenueTipsOnly(report, async () => ({ venueTips: "Park behind the gym.", leftOut: "Their coach yells a lot." }));
    expect(r.report.communityNotes).toBe("Park behind the gym.");
    expect(r.report.rawNotes).toBe("Good game.\n\n[Not shown in the pre-game notes] Their coach yells a lot.");
    expect(r.held).toBe(true);
  });

  it("leaves clean tips and the original notes alone", async () => {
    const r = await keepVenueTipsOnly({ ...report, communityNotes: "Park behind the gym." }, async (t) => ({ venueTips: t, leftOut: "" }));
    expect(r).toEqual({ report: { communityNotes: "Park behind the gym.", rawNotes: "Good game." }, held: false });
  });

  it("publishes nothing when the check fails, is off, or returns nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const split of [null, async () => { throw new Error("down"); }, async () => ({ venueTips: "", leftOut: "" })]) {
      const r = await keepVenueTipsOnly(report, split);
      expect(r.report.communityNotes).toBe("");
      expect(r.report.rawNotes).toContain(report.communityNotes);
      expect(r.held).toBe(true);
    }
  });

  it("skips the check when there are no tips", async () => {
    const split = vi.fn();
    expect((await keepVenueTipsOnly({ communityNotes: " ", rawNotes: "x" }, split)).held).toBe(false);
    expect(split).not.toHaveBeenCalled();
  });
});
