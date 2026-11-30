type RequesterEvidence = { assigned_by?: string | null; summary: string; reply_draft: string };

// Recover legacy metadata from an explicit request attribution, never a name merely mentioned.
export function resolveRequester(plan: RequesterEvidence): string | null {
  if (plan.assigned_by?.trim()) return plan.assigned_by.trim();
  const name = "[\\p{Lu}][\\p{L}’'\\-]*(?:[ \\t]+[\\p{Lu}][\\p{L}’'\\-]*){0,3}";
  const summary = plan.summary.trim();
  const greeting = new RegExp(`^(?:Hi|Hello|Dear|Hey)[ \\t]+(${name})[ \\t]*[,!:]`, "u").exec(plan.reply_draft.trim());
  const subject = new RegExp(`^(${name})(?=\\s+[\\p{Ll}])`, "u").exec(summary);
  const attribution = new RegExp(`^(${name})\\s+(?:asks|requests|wants|needs|has asked|has requested|asked|requested|is requesting|is asking)\\b`, "u").exec(summary);
  // Legacy summaries use varied verbs ("Casey corrected", "Jamie is requesting").
  // A named subject corroborated by the reply's addressee is independent evidence;
  // it must not depend on a small allowlist of request verbs.
  const candidate = (greeting && subject ? subject[1] : attribution?.[1]);
  if (!candidate) return null;
  if (/^(?:the|this|someone|you|your|he|she|they|it|we|i|a|an)$/i.test(candidate)) return null;
  // An edited reply addressing somebody else makes the evidence ambiguous.
  if (greeting && candidate.toLowerCase() !== greeting[1].toLowerCase() &&
    !candidate.toLowerCase().startsWith(greeting[1].toLowerCase() + " ") &&
    !greeting[1].toLowerCase().startsWith(candidate.toLowerCase() + " ")) return null;
  return candidate;
}
