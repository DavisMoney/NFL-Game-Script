import { describe, expect, it } from "vitest";
import { cardinalWords, humanizeNumbers, ordinalWords } from "./numberWords";

describe("cardinalWords", () => {
  it("handles single digits and teens", () => {
    expect(cardinalWords(0)).toBe("zero");
    expect(cardinalWords(7)).toBe("seven");
    expect(cardinalWords(12)).toBe("twelve");
    expect(cardinalWords(19)).toBe("nineteen");
  });

  it("handles tens and compound tens", () => {
    expect(cardinalWords(20)).toBe("twenty");
    expect(cardinalWords(24)).toBe("twenty-four");
    expect(cardinalWords(90)).toBe("ninety");
  });

  it("handles hundreds", () => {
    expect(cardinalWords(100)).toBe("one hundred");
    expect(cardinalWords(101)).toBe("one hundred one");
    expect(cardinalWords(350)).toBe("three hundred fifty");
  });
});

describe("ordinalWords", () => {
  it("handles irregular ones", () => {
    expect(ordinalWords(1)).toBe("first");
    expect(ordinalWords(2)).toBe("second");
    expect(ordinalWords(3)).toBe("third");
    expect(ordinalWords(12)).toBe("twelfth");
  });

  it("handles compound tens", () => {
    expect(ordinalWords(21)).toBe("twenty-first");
    expect(ordinalWords(33)).toBe("thirty-third");
    expect(ordinalWords(40)).toBe("fortieth");
  });
});

describe("humanizeNumbers", () => {
  it("spells out ordinal-suffixed numbers", () => {
    expect(humanizeNumbers("3rd and 12")).toBe("third and twelve");
    expect(humanizeNumbers("1st down")).toBe("first down");
  });

  it("spells out plain integers", () => {
    expect(humanizeNumbers("24-27")).toBe("twenty-four-twenty-seven");
    expect(humanizeNumbers("gains 12 yards")).toBe("gains twelve yards");
  });

  it("speaks decimals as point-separated digits", () => {
    expect(humanizeNumbers("swung it 22.4 points")).toBe(
      "swung it twenty-two point four points",
    );
  });

  it("leaves non-numeric text untouched", () => {
    expect(humanizeNumbers("Chiefs take the lead")).toBe("Chiefs take the lead");
  });
});
