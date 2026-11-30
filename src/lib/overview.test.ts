import test from "node:test";
import assert from "node:assert/strict";
import { buildOverview } from "./overview";
import type { listTaskPlans } from "./workspace-db";

type Plan = Awaited<ReturnType<typeof listTaskPlans>>[number];
function plan(changes: Partial<Plan> = {}): Plan {
  return { id: "example", title: "Project", assigned_by: "Riley", summary: "", reply_draft: "", tasks: [], completed: {}, completed_at: {}, archived_at: null, saved_on: "2026-11-30", ...changes };
}
const task = (title: string, date: string | null, pending = false) => ({ title, deadline: null, due_date: date, review: pending ? "pending" as const : "accepted" as const });

test("brief separates overdue, today, week, undated, and unaccepted tasks", () => {
  const result = buildOverview([plan({ tasks: [task("Overdue", "2026-11-29"), task("Today", "2026-11-30"), task("Friday", "2026-12-04"), task("Undated", null), task("Pending", "2026-11-30", true)] })], "2026-11-30", "America/New_York");
  assert.deepEqual(result.priorities.map((item) => item.title), ["Overdue", "Today"]);
  assert.equal(result.week.length, 2);
  assert.equal(result.undated.length, 1);
  assert.equal(result.pendingPlans, 1);
  assert.equal(result.days[0].count, 1);
  assert.equal(result.days[4].count, 1);
});
test("archived tasks are excluded from work ahead but dated completions retain progress", () => {
  const result = buildOverview([plan({ archived_at: "2026-11-30", tasks: [task("Open archived", "2026-11-30"), task("Done archived", "2026-11-30")], completed: { "1": true }, completed_at: { "1": "2026-11-30T18:00:00Z" } })], "2026-11-30", "America/New_York");
  assert.equal(result.open.length, 0);
  assert.equal(result.completedToday, 1);
  assert.equal(result.completedWeek, 1);
});
test("completion counts respect the user's time zone and do not guess legacy completion dates", () => {
  const result = buildOverview([plan({ tasks: [task("Sunday local", null), task("Monday local", null), task("Legacy", null)], completed: { "0": true, "1": true, "2": true }, completed_at: { "0": "2026-11-30T01:00:00Z", "1": "2026-11-30T18:00:00Z" } })], "2026-11-30", "America/New_York");
  assert.equal(result.completedToday, 1);
  assert.equal(result.completedWeek, 1);
  assert.equal(result.earlierCompletions, 1);
});
test("week boundaries include weekends and handle a year change", () => {
  const result = buildOverview([], "2027-01-03", "UTC");
  assert.equal(result.start, "2026-12-28");
  assert.equal(result.end, "2027-01-04");
  assert.equal(result.days.length, 7);
});
