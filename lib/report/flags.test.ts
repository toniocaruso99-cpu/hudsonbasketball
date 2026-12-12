import { describe, expect, it } from "vitest";
import { computeFlags } from "./flags";
import { EMPTY_ORGANIZED, type Organized } from "./types";

const fine = { coaches: 4, players: 4, table: 4, site: 4 };

describe("computeFlags", () => {
  it("returns nothing for a clean game", () => {
    expect(computeFlags(EMPTY_ORGANIZED, fine)).toEqual([]);
  });

  it("flags safety issues and low ratings", () => {
    const o: Organized = {
      ...EMPTY_ORGANIZED,
      incidents: [
        { type: "ejection", description: "Player ejected", severity: "medium" },
        { type: "fan_control", description: "Chants", severity: "high" },
        { type: "technical", description: "Coach T", severity: "low" },
      ],
      lockerRoom: { access: "shared", locked: false, adequate: false, notes: "" },
      escort: { escorted: false, needed: true, notes: "" },
    };
    const flags = computeFlags(o, { ...fine, site: 1, coaches: 2 });
    const reasons = flags.map((f) => f.reason);
    expect(reasons).toContain("Ejection");
    expect(reasons).toContain("Fan control incident (high severity)");
    expect(reasons).toContain("No escort, and the referee felt one was needed");
    expect(reasons).toContain("Locker room was not private");
    expect(reasons).not.toContain("Locker room was not locked"); // shared already covers it
    expect(flags.find((f) => f.reason === "Site management rated 1 of 5")?.level).toBe("high");
    expect(flags.find((f) => f.reason === "Coaches rated 2 of 5")?.level).toBe("medium");
    expect(reasons.some((r) => r.startsWith("Technical"))).toBe(false); // a low-severity T is routine
  });

  it("does not flag a missing escort the referee did not need", () => {
    expect(computeFlags({ ...EMPTY_ORGANIZED, escort: { escorted: false, needed: false, notes: "" } }, fine)).toEqual([]);
  });
});
