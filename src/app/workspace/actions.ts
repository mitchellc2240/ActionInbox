"use server";

import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth";
import { acceptAllTasks, deletePlan, editSavedTask, saveReplyDraft, saveRequester, setTask } from "@/lib/workspace-db";
import { calendarDate } from "@/lib/deadlines";
import { isTaskPriority } from "@/lib/task-priorities";

const planIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isTaskReference(planId: string, index: number) {
  return typeof planId === "string" && planIdPattern.test(planId) && Number.isInteger(index) && index >= 0 && index < 100;
}

function refreshTasks() {
  revalidatePath("/workspace");
  revalidatePath("/overview");
  revalidatePath("/workspace/calendar");
}

/** Marks a saved task done or open. Returns an error message, or "" on success. */
export async function updateTask(planId: string, index: number, done: boolean) {
  if (!isTaskReference(planId, index) || typeof done !== "boolean") return "Invalid task.";
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return "Sign in again to update this task.";
    if (!await setTask(session.user.id, planId, index, done)) return "This task is no longer available.";
  } catch {
    return "Could not update this task. Try again.";
  }
  refreshTasks();
  return "";
}

export async function acceptAll(planId: string, _previous: string, _form: FormData) {
  if (typeof planId !== "string" || !planIdPattern.test(planId)) return "Invalid plan.";
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return "Sign in again to accept these tasks.";
    if (!await acceptAllTasks(session.user.id, planId)) return "This plan is no longer available.";
  } catch {
    return "Could not accept the tasks. Try again shortly.";
  }
  refreshTasks();
  return "";
}

export async function changeTask(planId: string, index: number, _previous: string, form: FormData) {
  if (!isTaskReference(planId, index)) return "Invalid task.";
  const intent = form.get("intent");
  if (intent !== "edit" && intent !== "remove" && intent !== "accept" && intent !== "decline") return "Choose a task action.";
  const date = form.get("due_date");
  const priority = form.get("priority");
  if (intent === "edit" && (typeof date !== "string" ||
    (date !== "" && (!/^(19\d{2}|2\d{3})-\d{2}-\d{2}$/.test(date) || calendarDate(date) !== date)))) {
    return "Choose a valid date.";
  }
  if (intent === "edit" && priority !== "" && !isTaskPriority(priority)) return "Choose a valid priority.";
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return "Sign in again to edit this task.";
    const changes = intent === "accept" ? { review: "accepted" as const }
      : intent === "edit" ? { deadline_suggested: false, due_date: date ? String(date) : null, priority: isTaskPriority(priority) ? priority : null }
      : null;
    const saved = await editSavedTask(session.user.id, planId, index, changes, intent === "accept" || intent === "decline");
    if (!saved) return "This task is no longer available.";
  } catch {
    return "Could not update the task. Try again shortly.";
  }
  refreshTasks();
  return "";
}

export async function updateReplyDraft(planId: string, _previous: { message: string; error: boolean }, form: FormData) {
  const submitted = form.get("reply_draft");
  // Browsers submit textarea line breaks as CRLF; store LF so the saved draft matches what's on screen.
  const draft = typeof submitted === "string" ? submitted.replace(/\r\n?/g, "\n") : null;
  if (typeof planId !== "string" || !planIdPattern.test(planId) || draft === null || draft.length > 12000) {
    return { message: "Enter a draft of up to 12,000 characters.", error: true };
  }
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return { message: "Sign in again to save this draft.", error: true };
    if (!await saveReplyDraft(session.user.id, planId, draft)) return { message: "This plan is no longer available.", error: true };
  } catch {
    return { message: "Could not save the draft. Try again shortly.", error: true };
  }
  revalidatePath("/workspace");
  revalidatePath("/overview");
  return { message: "Draft saved.", error: false };
}

export async function removePlan(planId: string, _previous: string, _form: FormData) {
  if (typeof planId !== "string" || !planIdPattern.test(planId)) return "Invalid plan.";
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return "Sign in again to delete this plan.";
    await deletePlan(session.user.id, planId);
  } catch {
    return "Could not delete the plan. Try again shortly.";
  }
  refreshTasks();
  return "";
}

export async function updateRequester(planId: string, _previous: { message: string; error: boolean }, form: FormData) {
  const submitted = form.get("assigned_by");
  if (typeof planId !== "string" || !planIdPattern.test(planId) || typeof submitted !== "string" || submitted.length > 200) {
    return { message: "Enter a name of up to 200 characters.", error: true };
  }
  try {
    const auth = getAuth();
    const session = auth && (await auth.getSession()).data;
    if (!session?.user) return { message: "Sign in again to save the requester.", error: true };
    if (!await saveRequester(session.user.id, planId, submitted.trim())) {
      return { message: "This plan is no longer available.", error: true };
    }
  } catch {
    return { message: "Could not save the requester. Try again shortly.", error: true };
  }
  refreshTasks();
  return { message: "Requester saved.", error: false };
}
