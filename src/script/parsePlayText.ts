import { cardinalWords, humanizeNumbers } from "./numberWords";

export type ParsedPlay =
  | { kind: "run"; subject: string; yards: number }
  | { kind: "pass"; subject: string; receiver: string; yards: number }
  | { kind: "fieldGoal"; subject: string; yards: number }
  | { kind: "other"; raw: string };

const FIELD_GOAL = /^(.+?)\s+(\d+)\s+Yd\s+Field Goal\s*(?:\(.*\))?$/i;
// ESPN's live format: "{receiver} {yards} Yd pass from {passer} (...)"
const PASS_FROM = /^(.+?)\s+(\d+)\s+Yd\s+pass from\s+(.+?)\s*(?:\(.*\))?$/i;
// Older/alternate format: "{passer} {yards} Yd Pass to {receiver} (...)"
const PASS_TO = /^(.+?)\s+(\d+)\s+Yd\s+Pass to\s+(.+?)\s*(?:\(.*\))?$/i;
const RUN = /^(.+?)\s+(\d+)\s+Yd\s+(?:Run|Rush)\s*(?:\(.*\))?$/i;

/**
 * Parses ESPN's compact box-score play text (e.g. "Will Dissly 5 Yd pass
 * from Trey Lance (Cameron Dicker Kick)") into its subject/yardage/receiver
 * parts so narration can build a natural sentence instead of reading the
 * shorthand verbatim. Falls back to the raw text, numbers humanized, for
 * shapes it doesn't know.
 */
export function parsePlayText(rawText: string): ParsedPlay {
  const text = rawText.trim();

  let m = FIELD_GOAL.exec(text);
  if (m) return { kind: "fieldGoal", subject: m[1].trim(), yards: Number(m[2]) };

  m = PASS_FROM.exec(text);
  if (m) return { kind: "pass", subject: m[3].trim(), receiver: m[1].trim(), yards: Number(m[2]) };

  m = PASS_TO.exec(text);
  if (m) return { kind: "pass", subject: m[1].trim(), receiver: m[3].trim(), yards: Number(m[2]) };

  m = RUN.exec(text);
  if (m) return { kind: "run", subject: m[1].trim(), yards: Number(m[2]) };

  return { kind: "other", raw: text };
}

/** Narratable clause describing how a parsed play happened, without a leading subject. */
export function playAction(play: ParsedPlay): string {
  switch (play.kind) {
    case "run":
      return `takes it in from ${cardinalWords(play.yards)} yards out`;
    case "pass":
      return `finds ${play.receiver} for a ${cardinalWords(play.yards)}-yard touchdown`;
    case "fieldGoal":
      return `splits the uprights from ${cardinalWords(play.yards)} yards`;
    case "other": {
      // Detailed play-by-play text (used for key plays) often starts with a
      // formation note and runs multiple sentences, e.g. "(Shotgun) K.Allen
      // pass short right intended for T.Kennedy INTERCEPTED by N.Reed at LAC
      // 34. N.Reed pushed ob at DET 06 for 60 yards (C.Reynolds)." Only the
      // first sentence, minus the formation note, reads well aloud.
      const withoutFormation = play.raw.replace(/^\([^)]*\)\s*/, "");
      const [firstSentence] = withoutFormation.split(/(?<=[.!])\s/);
      return humanizeNumbers(firstSentence.replace(/[.!]$/, ""));
    }
  }
}

/** The player or unit that should read as the sentence subject. */
export function playSubject(play: ParsedPlay, fallback: string): string {
  return play.kind === "other" ? fallback : play.subject;
}
