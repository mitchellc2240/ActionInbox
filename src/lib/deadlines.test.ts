import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarDate, localDate, validTimeZone } from "./deadlines";

const sunday = "2026-11-29";
const friday = "2026-11-27";

const cases: [string, string, string | null][] = [
  ["Friday", sunday, "2026-12-04"],
  ["this Friday", sunday, "2026-12-04"],
  ["next Friday", sunday, "2026-12-04"],
  ["Friday", friday, "2026-11-27"],
  ["next Friday", friday, "2026-12-04"],
  ["Fri", sunday, "2026-12-04"],
  ["Tues", sunday, "2026-12-01"],
  ["today", sunday, "2026-11-29"],
  ["tomorrow", sunday, "2026-11-30"],
  ["in 2 weeks", sunday, "2026-12-13"],
  ["in two weeks", sunday, "2026-12-13"],
  ["in a week", sunday, "2026-12-06"],
  ["in three days", sunday, "2026-12-02"],
  ["by Friday 5pm", sunday, "2026-12-04"],
  ["Friday at 5:00 PM EST", sunday, "2026-12-04"],
  ["EOD Friday", sunday, "2026-12-04"],
  ["end of day Friday", sunday, "2026-12-04"],
  ["by close of business Friday", sunday, "2026-12-04"],
  ["Monday morning", sunday, "2026-11-30"],
  ["Friday, December 4", sunday, "2026-12-04"],
  ["Friday December 4", sunday, "2026-12-04"],
  ["Dec 4", sunday, "2026-12-04"],
  ["December 4th at noon", sunday, "2026-12-04"],
  ["4th of December", sunday, "2026-12-04"],
  ["12/4", sunday, "2026-12-04"],
  ["December 4, 2026", sunday, "2026-12-04"],
  ["2026-12-04", sunday, "2026-12-04"],
  ["end of the week", sunday, "2026-12-04"],
  ["end of month", sunday, "2026-11-30"],
  ["Jan 5", "2026-12-20", "2027-01-05"],
  ["Dec 20", "2027-01-05", "2026-12-20"],
  ["Nov 15", sunday, "2026-11-15"],
  ["Feb 29", sunday, "2028-02-29"],
  ["Feb 30", sunday, null],
  ["next week", sunday, null],
  ["ASAP", sunday, null],
  ["", sunday, null],
];

for (const [wording, reference, expected] of cases) {
  test(`"${wording}" from ${reference}`, () => {
    assert.equal(calendarDate(wording, reference), expected);
  });
}

test("relative wording needs a reference date", () => {
  assert.equal(calendarDate("Friday"), null);
  assert.equal(calendarDate("2026-12-04"), "2026-12-04");
});

test("time zones", () => {
  assert.equal(validTimeZone("America/New_York"), "America/New_York");
  assert.equal(validTimeZone("Not/AZone"), "UTC");
  assert.equal(validTimeZone(42), "UTC");
  const lateEvening = new Date("2026-11-30T03:30:00Z");
  assert.equal(localDate(lateEvening, "America/New_York"), "2026-11-29");
  assert.equal(localDate(lateEvening, "UTC"), "2026-11-30");
});
