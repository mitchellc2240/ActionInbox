import test from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, parsePreferences, preferenceInstructions } from "./analysis-preferences";
import { tierForPrices, usagePeriod, planOptions } from "./plan-options";
import { personalizedDate, proposedDate } from "./personalized-dates";

function form(changes: Record<string, string> = {}) {
  const result = new FormData();
  for (const [key, value] of Object.entries({ ...defaultPreferences, ...changes })) result.set(key, value);
  return result;
}
test("personal preferences validate and contribute to the analysis instructions", () => {
  const parsed = parsePreferences(form({ role_context: "Student", name_aliases: "Mitchell, Mitch", reply_length: "short", writing_instructions: "Use bullets", time_zone: "America/New_York", date_format: "dmy" }));
  assert.ok(parsed);
  const instructions = preferenceInstructions(parsed).join("\n");
  for (const text of ["Student", "Mitchell, Mitch", "Use bullets", "day/month", "one or two sentences"]) assert.ok(instructions.includes(text));
});
test("invalid preferences are rejected instead of entering a prompt or saved settings", () => {
  for (const changes of [{ time_zone: "invalid/time" }, { writing_instructions: "x".repeat(1001) }, { suggestion_days: "0" }, { suggestion_days: "31" }, { reply_length: "unlimited" }, { date_format: "bad" }] as Record<string, string>[]) {
    assert.equal(parsePreferences(form(changes)), null);
  }
});
test("plan recognition uses configured IDs, preserves legacy Plus, and prefers Pro", () => {
  assert.equal(tierForPrices(["old-supporter"], "old-supporter", "pro"), "plus");
  assert.equal(tierForPrices(["old-supporter", "pro"], "old-supporter", "pro"), "pro");
  assert.equal(tierForPrices(["unrelated"], "old-supporter", "pro"), null);
  assert.equal(tierForPrices(["same"], "same", "same"), "plus");
  assert.deepEqual(Object.values(planOptions).map((plan) => plan.limit), [20, 200, 500]);
});
test("monthly reset uses UTC calendar boundaries, including December", () => {
  assert.deepEqual(usagePeriod(new Date("2026-12-31T23:59:59Z")), { day: "2026-12-31", month: "2026-12-01", reset: "2027-01-01" });
});
test("date interpretation honors date format without changing ISO dates or relative dates", () => {
  assert.equal(personalizedDate("04/12/2026", "2026-11-30", "dmy"), "2026-12-04");
  assert.equal(personalizedDate("04/12/2026", "2026-11-30", "mdy"), "2026-04-12");
  assert.equal(personalizedDate("2026-12-04", "2026-11-30", "dmy"), "2026-12-04");
  assert.equal(personalizedDate("Friday", "2026-11-30", "dmy"), "2026-12-04");
  assert.equal(proposedDate("2026-11-30", "3"), "2026-12-03");
});
