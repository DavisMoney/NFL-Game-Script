import { describe, expect, it } from "vitest";
import { parsePlayText, playAction, playSubject } from "./parsePlayText";

describe("parsePlayText", () => {
  it("parses ESPN's live pass format (receiver first, 'pass from' passer)", () => {
    const play = parsePlayText("Will Dissly 5 Yd pass from Trey Lance (Cameron Dicker Kick)");
    expect(play).toEqual({ kind: "pass", subject: "Trey Lance", receiver: "Will Dissly", yards: 5 });
  });

  it("parses the alternate 'Pass to' format", () => {
    const play = parsePlayText("P.Mahomes 12 Yd Pass to T.Kelce (Touchdown)");
    expect(play).toEqual({ kind: "pass", subject: "P.Mahomes", receiver: "T.Kelce", yards: 12 });
  });

  it("parses rush plays, including the 'Rush' spelling", () => {
    expect(parsePlayText("Kimani Vidal 2 Yd Rush (Cameron Dicker Kick)")).toEqual({
      kind: "run",
      subject: "Kimani Vidal",
      yards: 2,
    });
    expect(parsePlayText("J.Allen 3 Yd Run (Touchdown)")).toEqual({
      kind: "run",
      subject: "J.Allen",
      yards: 3,
    });
  });

  it("parses field goals, including a trailing space before the parenthetical", () => {
    expect(parsePlayText("Cameron Dicker 23 Yd Field Goal ")).toEqual({
      kind: "fieldGoal",
      subject: "Cameron Dicker",
      yards: 23,
    });
  });

  it("falls back to humanized raw text for unrecognized shapes", () => {
    const play = parsePlayText("N.Reed 34 Yd Interception Return (Touchdown)".replace("Interception Return", "Fumble Recovery"));
    expect(play.kind).toBe("other");
  });
});

describe("playAction / playSubject", () => {
  it("builds a natural action clause with numbers spelled out", () => {
    const play = parsePlayText("Will Dissly 5 Yd pass from Trey Lance (Cameron Dicker Kick)");
    expect(playSubject(play, "fallback")).toBe("Trey Lance");
    expect(playAction(play)).toBe("finds Will Dissly for a five-yard touchdown");
  });

  it("uses the fallback subject for unparsed play text", () => {
    const play = parsePlayText("Blocked kick recovered in end zone");
    expect(playSubject(play, "Detroit Lions")).toBe("Detroit Lions");
    expect(playAction(play)).not.toMatch(/\d/);
  });

  it("strips formation notes and trailing sentences from detailed play-by-play text", () => {
    const play = parsePlayText(
      "(Shotgun) K.Allen pass short right intended for T.Kennedy INTERCEPTED by N.Reed at LAC 34. N.Reed pushed ob at DET 06 for 60 yards (C.Reynolds).",
    );
    expect(playAction(play)).toBe(
      "K.Allen pass short right intended for T.Kennedy INTERCEPTED by N.Reed at LAC thirty-four",
    );
  });
});
