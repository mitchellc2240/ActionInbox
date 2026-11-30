import test from "node:test";
import assert from "node:assert/strict";
import { parseManualTask } from "./manual-task";
import { recipientNames } from "./analysis-preferences";

function fields(changes: Record<string, string> = {}) {
  const form = new FormData();
  Object.entries({ title: "Prepare a project brief", due_date: "", priority: "", ...changes }).forEach(([key, value]) => form.set(key, value));
  return form;
}
test("manual tasks are accepted immediately and allow an absent date or priority", () => {
  assert.deepEqual(parseManualTask(fields()), { title: "Prepare a project brief", due_date: null, deadline: null, priority: null, review: "accepted" });
  assert.equal(parseManualTask(fields({ due_date: "2026-12-04", priority: "urgent" }))?.due_date, "2026-12-04");
});
test("manual task validation rejects blank titles, impossible dates, and invalid priorities", () => {
  for (const changes of [{ title: " " }, { title: "x".repeat(201) }, { due_date: "2026-02-30" }, { priority: "anything" }] as Record<string, string>[]) {
    assert.equal(parseManualTask(fields(changes)), null);
  }
});
test("aliases supplement the account name and cannot replace it", () => {
  assert.equal(recipientNames("Mitchell Cesanek", "Mitch, MC"), "Mitchell Cesanek, Mitch, MC");
  assert.equal(recipientNames("Mitchell Cesanek", ""), "Mitchell Cesanek");
  assert.equal(recipientNames("Mitchell Cesanek", "Mitchell Cesanek;Mitch\nMC"), "Mitchell Cesanek, Mitch, MC");
});
