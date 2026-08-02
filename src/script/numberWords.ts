const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];

const TENS = [
  "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
];

const ORDINAL_ONES = [
  "zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh",
  "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth",
  "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth",
];

const ORDINAL_TENS = [
  "", "", "twentieth", "thirtieth", "fortieth", "fiftieth", "sixtieth",
  "seventieth", "eightieth", "ninetieth",
];

/** Converts a non-negative integer (0-999) to spoken word form, e.g. 24 -> "twenty-four". */
export function cardinalWords(n: number): string {
  if (n < 0) return `negative ${cardinalWords(-n)}`;
  if (n < 20) return ONES[n];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rest = n % 10;
    return rest === 0 ? TENS[tens] : `${TENS[tens]}-${ONES[rest]}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    return rest === 0 ? `${ONES[hundreds]} hundred` : `${ONES[hundreds]} hundred ${cardinalWords(rest)}`;
  }
  return String(n);
}

/** Converts a non-negative integer (0-999) to spoken ordinal form, e.g. 12 -> "twelfth". */
export function ordinalWords(n: number): string {
  if (n < 0) return `negative ${ordinalWords(-n)}`;
  if (n < 20) return ORDINAL_ONES[n];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rest = n % 10;
    return rest === 0 ? ORDINAL_TENS[tens] : `${TENS[tens]}-${ORDINAL_ONES[rest]}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    return rest === 0 ? `${ONES[hundreds]} hundredth` : `${ONES[hundreds]} hundred ${ordinalWords(rest)}`;
  }
  return String(n);
}

/** Speaks a decimal fraction digit-by-digit, e.g. "45" -> "four five". */
function digitsWords(digits: string): string {
  return digits
    .split("")
    .map((d) => ONES[Number(d)])
    .join(" ");
}

/**
 * Rewrites digits embedded in freeform text into spoken words, so narration
 * never reads a bare numeral aloud. Handles ordinal suffixes ("3rd" ->
 * "third"), decimals ("22.4" -> "twenty-two point four"), and plain
 * integers ("24" -> "twenty-four"), in that order so decimals aren't first
 * torn apart by the plain-integer pass.
 */
export function humanizeNumbers(text: string): string {
  return text
    .replace(/\b(\d+)\.(\d+)\b/g, (_, whole: string, frac: string) => {
      return `${cardinalWords(Number(whole))} point ${digitsWords(frac)}`;
    })
    .replace(/\b(\d+)(st|nd|rd|th)\b/gi, (_, num: string) => ordinalWords(Number(num)))
    .replace(/\b\d+\b/g, (num) => cardinalWords(Number(num)));
}
