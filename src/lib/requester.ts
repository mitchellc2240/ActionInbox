type RequesterEvidence = { assigned_by?: string | null; summary: string; reply_draft: string };

// Recover legacy metadata from an explicit request attribution, never a name merely mentioned.
export function resolveRequester(plan: RequesterEvidence): string | null {
  if (plan.assigned_by?.trim()) return plan.assigned_by.trim();
  const name = "[\\p{Lu}][\\p{L}’'\\-]*(?:[ \\t]+[\\p{Lu}][\\p{L}’'\\-]*){0,3}";
  const attribution = new RegExp(`^(` + name + `)\\s+(?:asks|requests|wants|needs|has asked|has requested|asked|requested)\\b`, "u").exec(plan.summary.trim());
  if (!attribution) return null;
  const candidate = attribution[1];
  if (/^(?:the|this|someone|you|your|he|she|they|it|we|i|a|an)$/i.test(candidate)) return null;
  const greeting = new RegExp(`^(?:Hi|Hello|Dear|Hey)[ \\t]+(${name})[ \\t]*[,!:]`, "u").exec(plan.reply_draft.trim());
  // An edited reply addressing somebody else makes the evidence ambiguous.
  if (greeting && candidate.toLowerCase() !== greeting[1].toLowerCase() &&
    !candidate.toLowerCase().startsWith(greeting[1].toLowerCase() + " ") &&
    !greeting[1].toLowerCase().startsWith(candidate.toLowerCase() + " ")) return null;
  return candidate;
}
