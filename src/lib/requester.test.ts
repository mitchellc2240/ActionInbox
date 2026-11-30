import test from "node:test";
import assert from "node:assert/strict";
import { resolveRequester } from "./requester";

test("recovers the requester from legacy summary and reply", () => {
  assert.equal(resolveRequester({ summary: "Riley asks for a summary of the client’s feedback by tomorrow.", reply_draft: "Hi Riley,\nI'll review the notes." }), "Riley");
});
test("preserves a recorded or corrected requester", () => {
  assert.equal(resolveRequester({ assigned_by: "Morgan", summary: "Riley asks for notes.", reply_draft: "Hi Riley," }), "Morgan");
});
test("does not mistake mentioned names or the recipient for the requester", () => {
  for (const summary of ["Upload Riley's notes.", "You need to send Riley a report.", "The client asks for a report."]) {
    assert.equal(resolveRequester({ summary, reply_draft: "Hi Riley," }), null);
  }
});
test("rejects conflicting sender clues", () => {
  assert.equal(resolveRequester({ summary: "Riley asks for notes.", reply_draft: "Hi Morgan," }), null);
});
test("supports full and international names with a first-name reply", () => {
  assert.equal(resolveRequester({ summary: "Élodie Martin requests the final brief.", reply_draft: "Hi Élodie," }), "Élodie Martin");
});
