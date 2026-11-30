import { resolveRequester } from "./requester";
import { neon } from "@neondatabase/serverless";
import { defaultPreferences, type AnalysisPreferences } from "./analysis-preferences";
import type { TaskPriority } from "./task-priorities";

export function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing");
  return neon(url);
}

export async function getAnalysisPreferences(userId: string): Promise<AnalysisPreferences> {
  const [preferences] = await database()`
    SELECT summary_length, task_scope, reply_tone, reply_sign_off, extra
    FROM actioninbox.analysis_preferences
    WHERE user_id = ${userId}
  ` as (AnalysisPreferences & { extra: Partial<AnalysisPreferences> })[];
  if (!preferences) return defaultPreferences;
  const { extra, ...saved } = preferences;
  return { ...defaultPreferences, ...saved, ...extra };
}

export async function saveAnalysisPreferences(userId: string, preferences: AnalysisPreferences) {
  await database()`
    INSERT INTO actioninbox.analysis_preferences (user_id, summary_length, task_scope, reply_tone, reply_sign_off, extra)
    VALUES (${userId}, ${preferences.summary_length}, ${preferences.task_scope}, ${preferences.reply_tone}, ${preferences.reply_sign_off}, ${JSON.stringify(preferences)}::jsonb)
    ON CONFLICT (user_id) DO UPDATE SET
      summary_length = EXCLUDED.summary_length,
      task_scope = EXCLUDED.task_scope,
      reply_tone = EXCLUDED.reply_tone,
      reply_sign_off = EXCLUDED.reply_sign_off, extra = EXCLUDED.extra
  `;
}

export async function savePlan(userId: string, result: string, reservation: string) {
  const [row] = await database()`
    WITH saved AS (
      INSERT INTO actioninbox.plans (user_id, result) VALUES (${userId}, ${result}::jsonb) RETURNING id
    ), completed AS (
      DELETE FROM actioninbox.analysis_reservations WHERE id = ${reservation}::uuid AND user_id = ${userId} AND EXISTS (SELECT 1 FROM saved)
    ) SELECT id FROM saved
  `;
  return row.id as string;
}

export type SavedPlan = {
  id: string;
  saved_on: string;
  archived_at: string | null;
  result: {
    source?: "manual" | "outlook";
    assignment_title: string | null;
    assigned_by?: string | null;
    summary: string;
    assignment_deadline?: string | null;
    assignment_due_date?: string | null;
    reply_draft: string;
    tasks: ({
      title: string;
      deadline: string | null;
      due_date?: string | null;
      priority?: TaskPriority | null;
      deadline_suggested?: boolean;
      review?: "pending" | "accepted";
    } | null)[];
  };
  completed: Record<string, boolean>;
};

function withRequester(plan: SavedPlan): SavedPlan {
  return { ...plan, result: { ...plan.result, assigned_by: resolveRequester(plan.result) } };
}

export const plansPerPage = 25;

export async function listPlans(userId: string, query: string, page: number, archived = false) {
  const plans = await database()`
    SELECT id, result, completed, archived_at::text, (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId} AND (archived_at IS NOT NULL) = ${archived}
      AND (${query} = '' OR strpos(lower(concat_ws(' ',
        result->>'assignment_title',
        result->>'summary',
        result->>'reply_draft',
        jsonb_path_query_array(result, '$.tasks[*].title')::text
      )), lower(${query})) > 0)
    ORDER BY created_at DESC, id DESC
    LIMIT ${plansPerPage + 1} OFFSET ${(page - 1) * plansPerPage}
  ` as SavedPlan[];
  return plans.map(withRequester);
}

export async function getPlan(userId: string, planId: string) {
  const [plan] = await database()`
    SELECT id, result, completed, archived_at::text, (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId} AND id = ${planId}::uuid
  ` as SavedPlan[];
  return plan ? withRequester(plan) : null;
}

export async function listTaskPlans(userId: string, includeArchived = false) {
  const plans = await database()`
    SELECT id, result->>'assignment_title' AS title, result->>'assigned_by' AS assigned_by, result->>'summary' AS summary, result->>'reply_draft' AS reply_draft, result->'tasks' AS tasks, completed, completed_at, archived_at::text,
      (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId} AND (${includeArchived} OR archived_at IS NULL)
    ORDER BY created_at DESC, id DESC
  ` as {
    id: string;
    title: string | null;
    assigned_by: string | null;
    summary: string;
    reply_draft: string;
    tasks: SavedPlan["result"]["tasks"];
    completed: SavedPlan["completed"];
    completed_at: Record<string, string>;
    archived_at: string | null;
    saved_on: string;
  }[];
  return plans.map((plan) => ({ ...plan, assigned_by: resolveRequester(plan) }));
}

export async function setTask(userId: string, planId: string, index: number, done: boolean) {
  const rows = await database()`
    UPDATE actioninbox.plans
    SET completed = jsonb_set(completed, ARRAY[${String(index)}]::text[], to_jsonb(${done}::boolean)),
        completed_at = CASE WHEN ${done}::boolean THEN
          jsonb_set(completed_at, ARRAY[${String(index)}]::text[], CASE WHEN completed->>${String(index)} = 'true' AND completed_at ? ${String(index)} THEN completed_at->${String(index)} ELSE to_jsonb(now()) END)
          ELSE completed_at - ${String(index)}::text END
    WHERE user_id = ${userId} AND id = ${planId}::uuid
      AND jsonb_typeof(result->'tasks'->${index}::integer) = 'object'
      AND (result->'tasks'->${index}::integer->>'review') IS DISTINCT FROM 'pending'
    RETURNING id
  `;
  return rows.length === 1;
}

export async function editSavedTask(userId: string, planId: string, index: number,
  changes: { review: "accepted" } | { due_date: string | null; priority: TaskPriority | null; deadline_suggested?: boolean } | null,
  reviewing: boolean,
) {
  const path = ["tasks", String(index)];
  const remove = changes === null;
  const rows = await database()`
    UPDATE actioninbox.plans
    SET result = jsonb_set(result, ${path}::text[],
          CASE WHEN ${remove}::boolean THEN 'null'::jsonb
               ELSE (result #> ${path}::text[]) || ${JSON.stringify(changes)}::jsonb
          END),
        completed = CASE WHEN ${remove}::boolean THEN completed - ${String(index)}::text ELSE completed END,
        completed_at = CASE WHEN ${remove}::boolean THEN completed_at - ${String(index)}::text ELSE completed_at END
    WHERE user_id = ${userId} AND id = ${planId}::uuid
      AND jsonb_typeof(result #> ${path}::text[]) = 'object'
      AND (COALESCE(result #>> (${path}::text[] || 'review'::text), '') = 'pending') = ${reviewing}::boolean
    RETURNING id
  `;
  return rows.length === 1;
}

export async function acceptAllTasks(userId: string, planId: string) {
  const rows = await database()`
    UPDATE actioninbox.plans
    SET result = jsonb_set(result, '{tasks}', (
      SELECT COALESCE(jsonb_agg(
        CASE WHEN jsonb_typeof(task) = 'object' AND task->>'review' = 'pending'
          THEN task || '{"review":"accepted"}'::jsonb ELSE task END
        ORDER BY idx), '[]'::jsonb)
      FROM jsonb_array_elements(result->'tasks') WITH ORDINALITY AS item(task, idx)
    ))
    WHERE user_id = ${userId} AND id = ${planId}::uuid
    RETURNING id
  `;
  return rows.length === 1;
}

export async function saveReplyDraft(userId: string, planId: string, draft: string) {
  const rows = await database()`
    UPDATE actioninbox.plans
    SET result = jsonb_set(result, '{reply_draft}', to_jsonb(${draft}::text))
    WHERE user_id = ${userId} AND id = ${planId}::uuid
    RETURNING id
  `;
  return rows.length === 1;
}

export async function saveRequester(userId: string, planId: string, name: string) {
  const rows = await database()`
    UPDATE actioninbox.plans
    SET result = jsonb_set(result, '{assigned_by}', to_jsonb(${name}::text))
    WHERE user_id = ${userId} AND id = ${planId}::uuid
    RETURNING id
  `;
  return rows.length === 1;
}

export async function deletePlan(userId: string, planId: string) {
  await database()`
    DELETE FROM actioninbox.plans
    WHERE user_id = ${userId} AND id = ${planId}::uuid
  `;
}

export async function archivePlans(userId: string, ids: string[], archive: boolean) {
  const rows = await database()`UPDATE actioninbox.plans
    SET archived_at = CASE WHEN ${archive} THEN now() ELSE NULL END
    WHERE user_id = ${userId} AND id = ANY(${ids}::uuid[])
      AND (archived_at IS NOT NULL) <> ${archive} RETURNING id`;
  return rows.length;
}

export async function createManualPlan(userId: string, result: string) {
  const [row] = await database()`INSERT INTO actioninbox.plans (user_id, result)
    VALUES (${userId}, ${result}::jsonb) RETURNING id`;
  return row.id as string;
}

export async function appendManualTask(userId: string, planId: string, task: string) {
  const rows = await database()`UPDATE actioninbox.plans
    SET result = jsonb_set(result, '{tasks}', (result->'tasks') || jsonb_build_array(${task}::jsonb))
    WHERE user_id = ${userId} AND id = ${planId}::uuid AND archived_at IS NULL
      AND jsonb_array_length(result->'tasks') < 100 RETURNING id`;
  return rows.length === 1;
}
