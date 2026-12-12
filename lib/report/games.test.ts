import { describe, expect, it } from "vitest";
import { addDays, defaultDay, gamesOnDay, searchGames } from "./games";
import type { Game } from "./types";

const g = (id: string, gameDate: string, tipTime: string, awayTeam: string, homeTeam: string, level = "Varsity"): Game =>
  ({ id, gameDate, tipTime, awayTeam, homeTeam, level });

const games = [
  g("a", "2026-12-11", "7:00 PM", "Holy Cross", "St. Mary's"),
  g("b", "2026-12-11", "11:30 AM", "Lakeview Christian", "Riverside Prep"),
  g("c", "2026-12-11", "", "Northfield Academy", "Holy Cross", "JV"),
  g("d", "2026-12-04", "6:00 PM", "St. Mary's", "Riverside Prep"),
];
const ids = (list: Game[]) => list.map((x) => x.id);

describe("report form games", () => {
  it("adds days across months", () => expect(addDays("2026-12-01", -1)).toBe("2026-11-30"));

  it("sorts a day by tip time, unknown times last", () => {
    expect(ids(gamesOnDay(games, "2026-12-11"))).toEqual(["b", "a", "c"]);
  });

  it("matches the start of words, ignoring punctuation, newest first", () => {
    expect(ids(searchGames(games, "st m"))).toEqual(["a", "d"]);
    expect(ids(searchGames(games, "marys riv"))).toEqual(["d"]);
    expect(ids(searchGames(games, "holy jv"))).toEqual(["c"]);
    expect(searchGames(games, "  ")).toEqual([]);
    expect(searchGames(games, "ross")).toEqual([]);
  });

  it("opens on last night in the morning, or when there is nothing today", () => {
    const both = [...games, g("e", "2026-12-12", "7:00 PM", "X", "Y")];
    expect(defaultDay(both, "2026-12-12", 9)).toBe("2026-12-11");
    expect(defaultDay(both, "2026-12-12", 21)).toBe("2026-12-12");
    expect(defaultDay(games, "2026-12-12", 21)).toBe("2026-12-11");
    expect(defaultDay([], "2026-12-12", 9)).toBe("2026-12-12");
  });
});
