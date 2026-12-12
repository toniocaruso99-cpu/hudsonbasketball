import { RATING_KEYS, RATING_META, type Flag, type Organized, type Ratings } from "./types";

/**
 * Things an assigner should see straight away. Deterministic (no AI) so a flag never
 * depends on how a summary was worded: it comes from the fields the referee confirmed.
 */
export function computeFlags(o: Organized, ratings: Ratings): Flag[] {
  const flags: Flag[] = [];
  const typeLabel: Record<string, string> = {
    ejection: "Ejection", technical: "Technical foul", fan_control: "Fan control incident",
    delay_of_game: "Delay of game", injury: "Injury", security: "Security incident", other: "Incident",
  };
  for (const i of o.incidents) {
    if (i.type === "ejection") flags.push({ level: "high", reason: i.severity === "high" ? "Ejection (high severity)" : "Ejection" });
    else if (i.type === "security" || i.type === "fan_control" || i.type === "injury") {
      if (i.severity !== "low") flags.push({ level: i.severity === "high" ? "high" : "medium", reason: `${typeLabel[i.type]} (${i.severity} severity)` });
    } else if (i.severity === "high") flags.push({ level: "high", reason: `${typeLabel[i.type]} (high severity)` });
  }
  if (o.escort.escorted === false && o.escort.needed === true) flags.push({ level: "high", reason: "No escort, and the referee felt one was needed" });
  if (o.lockerRoom.access === "shared") flags.push({ level: "medium", reason: "Locker room was not private" });
  else if (o.lockerRoom.locked === false) flags.push({ level: "medium", reason: "Locker room was not locked" });
  for (const k of RATING_KEYS) {
    if (ratings[k] <= 2) flags.push({ level: ratings[k] === 1 ? "high" : "medium", reason: `${RATING_META[k].label} rated ${ratings[k]} of 5` });
  }
  return flags;
}
