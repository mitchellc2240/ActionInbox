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

for (const [person, summary] of [
  ["Riley", "Riley asks for a summary of the client’s feedback by tomorrow, plus uploading the original notes to the shared folder and renaming the file to “Client Feedback – November.”"],
  ["Casey", "Casey corrected the deadline for the vendor quote and asked that the revised quote be sent by Tuesday instead of Friday."],
  ["Jamie", "Jamie is requesting the launch checklist this Friday, the final graphics next Friday, and a short announcement for the launch."],
  ["Taylor", "Taylor is requesting the final workshop slides by Friday and asks that the attendee handout be uploaded to the shared folder."],
  ["Jordan", "Jordan is requesting two deliverables: a revised proposal with updated pricing and launch timeline by November 20, 2026, and a budget spreadsheet by November 24, 2026."],
]) {
  test(`legacy saved plan recovers ${person}`, () => {
    assert.equal(resolveRequester({ summary, reply_draft: `Hi ${person},\n\nThank you for the note.` }), person);
  });
}

test("corroboration handles verbs beyond request wording without guessing from a greeting alone", () => {
  assert.equal(resolveRequester({ summary: "Morgan updated the deliverables and moved the launch date.", reply_draft: "Dear Morgan," }), "Morgan");
  assert.equal(resolveRequester({ summary: "Please prepare the report.", reply_draft: "Hi Morgan," }), null);
  assert.equal(resolveRequester({ summary: "Riley corrected the date.", reply_draft: "Hi Morgan," }), null);
});
