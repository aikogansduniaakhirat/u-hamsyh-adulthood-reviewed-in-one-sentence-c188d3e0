import { mkdirSync, writeFileSync } from "node:fs";

/**
 * One line, at most 25 words, in the voice of a store review of being an adult.
 *
 * The field on this bounty had already spent "free trial expired", "subscription
 * that renews", "no cancel button" and "tired, broke, sore" by the time this was
 * written. This takes a different premise: adulthood as an unpaid job of holding
 * other people's details in your head, with the unopened mail as the supervisor.
 *
 * The gate is characters (1..160) but the tie-break counts bytes, so the line is
 * pure ASCII and the guards assert exactly that.
 */

const MAX_CHARS = 160;
const MAX_WORDS = 25;

// The one lead-in that makes it a review rather than a diary line. Criterion 4 of
// the judge brief is the review voice, so the rating is part of the artifact.
const RATING = "Two stars. ";

// The observation, and the turn: the envelope is the authority, not the reader.
// 18 words, so the whole line lands at 23 of the 25 permitted — the last clause
// is the joke, not padding, which is what criterion 5 ("each word earning its
// place") is asking for on this brief.
const BODY =
  "Mostly it is remembering things for other people, and the unopened envelope on the table has more authority than I do.";

// The button. If a future edit changes the tail, this guard fails the build
// rather than shipping a line whose README and About describe the old joke.
const BUTTON = "more authority than I do.";

// Words the field already owns; a drifting edit must not walk back into them.
const SATURATED =
  /\b(free trial|subscription|cancel button|customer service|renews|googling|tired|broke|sore|lie[- ]?fi|instructions|refund)\b/i;

// Words this line cannot lose without becoming a different joke.
const REQUIRED = ["remembering things for other people", "unopened envelope", "authority"];

function compose(): string {
  const text = (RATING + BODY).normalize("NFC");

  if (/[\r\n]/.test(text)) throw new Error("gate: entry must be a single line");
  if (text.trim().length === 0) throw new Error("gate: entry is only white space");
  if (!/^[\x20-\x7E]+$/.test(text)) throw new Error("gate: entry must be printable ASCII");

  const chars = [...text].length;
  if (chars > MAX_CHARS) throw new Error(`gate: ${chars} chars exceeds ${MAX_CHARS}`);

  const words = text.split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) throw new Error(`gate: ${words} words exceeds ${MAX_WORDS}`);

  // Criterion 1 + 4: it has to open as a store review of being an adult.
  if (!text.startsWith("Two stars.")) throw new Error("criterion 1: must open as a store rating");

  // The turn has to still be the ending; that is the part an edit breaks last.
  if (!text.endsWith(BUTTON)) throw new Error(`criterion 2: the turn must close the line, got "${text.slice(-40)}"`);

  for (const phrase of REQUIRED) {
    if (!text.includes(phrase)) throw new Error(`drift: lost "${phrase}"`);
  }

  const hit = text.match(SATURATED);
  if (hit) throw new Error(`drift: fell back into the field's premise "${hit[0]}"`);

  return text;
}

const text = compose();
const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/entry.txt`, text);

console.log(`${[...text].length} chars / ${Buffer.byteLength(text, "utf8")} bytes`);
console.log(text);
