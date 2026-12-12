import type { SubmitInput } from "./types";

type Split = (tips: string) => Promise<{ venueTips: string; leftOut: string }>;

/**
 * Pre-game notes may only cover the venue and the table personnel. Whatever isn't allowed is kept with the
 * referee's original notes, which only assigners see. If the check can't run, nothing is published.
 */
export async function keepVenueTipsOnly<T extends Pick<SubmitInput, "communityNotes" | "rawNotes">>(
  report: T,
  split: Split | null,
): Promise<{ report: T; held: boolean }> {
  const tips = report.communityNotes.trim();
  if (!tips) return { report: { ...report, communityNotes: "" }, held: false };
  let result = { venueTips: "", leftOut: tips };
  if (split) {
    try {
      result = await split(tips);
      // Never lose text: if everything disappeared without explanation, hold the original.
      if (!result.venueTips && !result.leftOut) result = { venueTips: "", leftOut: tips };
    } catch (e) {
      console.error("keepVenueTipsOnly", e);
    }
  }
  if (!result.leftOut) return { report: { ...report, communityNotes: result.venueTips }, held: false };
  const rawNotes = [report.rawNotes.trim(), `[Not shown in the pre-game notes] ${result.leftOut}`].filter(Boolean).join("\n\n");
  return { report: { ...report, communityNotes: result.venueTips, rawNotes }, held: true };
}
