"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { archivePlans, appendManualTask, createManualPlan } from "@/lib/workspace-db";
import { parseManualTask } from "@/lib/manual-task";

const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export type PlanActionResult = { error: boolean; message: string };

export async function bulkArchive(_previous: PlanActionResult, form: FormData): Promise<PlanActionResult> {
  const ids = [...new Set(form.getAll("plan_id"))];
  const intent = form.get("intent");
  if (!ids.length || ids.length > 26 || ids.some((id) => typeof id !== "string" || !idPattern.test(id)) ||
    (intent !== "archive" && intent !== "restore")) return { error: true, message: "Select up to 26 plans." };
  try {
    const user = (await getAuth()?.getSession())?.data?.user;
    if (!user) return { error: true, message: "Sign in again to update your plans." };
    const count = await archivePlans(user.id, ids as string[], intent === "archive");
    revalidatePath("/workspace");
  revalidatePath("/overview");
    revalidatePath("/workspace/calendar");
    return { error: false, message: `${count} ${count === 1 ? "plan" : "plans"} ${intent === "archive" ? "archived" : "restored"}.` };
  } catch { return { error: true, message: "Could not update plans. Try again." }; }
}

export async function saveManualTask(planId: string | null, _previous: PlanActionResult, form: FormData): Promise<PlanActionResult> {
  const task = parseManualTask(form);
  const name = form.get("plan_name");
  const notes = form.get("notes");
  if (!task || (planId !== null && !idPattern.test(planId)) ||
    (planId === null && (typeof name !== "string" || name.length > 200 || typeof notes !== "string" || notes.length > 2000))) {
    return { error: true, message: "Enter a task title (up to 200 characters), a valid date and priority. Notes can be up to 2,000 characters." };
  }
  let savedId: string;
  try {
    const user = (await getAuth()?.getSession())?.data?.user;
    if (!user) return { error: true, message: "Sign in again to create a task." };
    if (planId) {
      if (!await appendManualTask(user.id, planId, JSON.stringify(task))) return { error: true, message: "Plan unavailable, archived, or at its 100-task limit." };
      savedId = planId;
    } else {
      savedId = await createManualPlan(user.id, JSON.stringify({ source: "manual", assignment_title: typeof name === "string" && name.trim() ? name.trim() : task.title,
        summary: String(notes).trim(), assigned_by: user.name || "You", reply_draft: "", assignment_deadline: null, tasks: [task] }));
    }
  } catch { return { error: true, message: "Could not save the task. Try again." }; }
  revalidatePath("/workspace");
  revalidatePath("/overview");
  revalidatePath("/workspace/calendar");
  redirect(`/workspace?plan=${savedId}#plan-${savedId}`);
}
