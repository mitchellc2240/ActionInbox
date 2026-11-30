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
    SELECT summary_length, task_scope, reply_tone, reply_sign_off
    FROM actioninbox.analysis_preferences
    WHERE user_id = ${userId}
  ` as AnalysisPreferences[];
  return preferences ?? defaultPreferences;
}

export async function saveAnalysisPreferences(userId: string, preferences: AnalysisPreferences) {
  await database()`
    INSERT INTO actioninbox.analysis_preferences (user_id, summary_length, task_scope, reply_tone, reply_sign_off)
    VALUES (${userId}, ${preferences.summary_length}, ${preferences.task_scope}, ${preferences.reply_tone}, ${preferences.reply_sign_off})
    ON CONFLICT (user_id) DO UPDATE SET
      summary_length = EXCLUDED.summary_length,
      task_scope = EXCLUDED.task_scope,
      reply_tone = EXCLUDED.reply_tone,
      reply_sign_off = EXCLUDED.reply_sign_off
  `;
}

export const dailyAnalysisLimit = 20;

export async function reserveAnalysis(userId: string) {
  const rows = await database()`
    WITH account_attempt AS (
      INSERT INTO actioninbox.analysis_usage AS usage (user_id, usage_day, attempts)
      VALUES (${userId}, (now() AT TIME ZONE 'UTC')::date, 1)
      ON CONFLICT (user_id, usage_day) DO UPDATE SET attempts = usage.attempts + 1
      WHERE usage.attempts < ${dailyAnalysisLimit}
      RETURNING usage_day
    )
    INSERT INTO actioninbox.beta_usage AS usage (usage_day, attempts)
    SELECT usage_day, 1 FROM account_attempt
    ON CONFLICT (usage_day) DO UPDATE SET attempts = usage.attempts + 1
    WHERE usage.attempts < 200
    RETURNING attempts
  `;
  return rows.length === 1;
}

/** Gives back an attempt reserved by reserveAnalysis when the analysis did not produce a plan. */
export async function releaseAnalysis(userId: string) {
  await database()`
    WITH account_release AS (
      UPDATE actioninbox.analysis_usage
      SET attempts = attempts - 1
      WHERE user_id = ${userId} AND usage_day = (now() AT TIME ZONE 'UTC')::date AND attempts > 1
      RETURNING usage_day
    ), account_delete AS (
      DELETE FROM actioninbox.analysis_usage
      WHERE user_id = ${userId} AND usage_day = (now() AT TIME ZONE 'UTC')::date AND attempts = 1
      RETURNING usage_day
    ), released AS (
      SELECT usage_day FROM account_release UNION ALL SELECT usage_day FROM account_delete
    )
    UPDATE actioninbox.beta_usage
    SET attempts = attempts - 1
    WHERE usage_day IN (SELECT usage_day FROM released) AND attempts > 1
  `;
}

export async function analysesUsedToday(userId: string) {
  const [row] = await database()`
    SELECT attempts FROM actioninbox.analysis_usage
    WHERE user_id = ${userId} AND usage_day = (now() AT TIME ZONE 'UTC')::date
  `;
  return Number(row?.attempts ?? 0);
}

export async function savePlan(userId: string, result: string) {
  const [row] = await database()`
    INSERT INTO actioninbox.plans (user_id, result)
    VALUES (${userId}, ${result}::jsonb)
    RETURNING id
  `;
  return row.id as string;
}

export type SavedPlan = {
  id: string;
  saved_on: string;
  result: {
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
      review?: "pending" | "accepted";
    } | null)[];
  };
  completed: Record<string, boolean>;
};

function withRequester(plan: SavedPlan): SavedPlan {
  return { ...plan, result: { ...plan.result, assigned_by: resolveRequester(plan.result) } };
}

export const plansPerPage = 25;

export async function listPlans(userId: string, query: string, page: number) {
  const plans = await database()`
    SELECT id, result, completed, (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId}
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
    SELECT id, result, completed, (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId} AND id = ${planId}::uuid
  ` as SavedPlan[];
  return plan ? withRequester(plan) : null;
}

export async function listTaskPlans(userId: string) {
  const plans = await database()`
    SELECT id, result->>'assignment_title' AS title, result->>'assigned_by' AS assigned_by, result->>'summary' AS summary, result->>'reply_draft' AS reply_draft, result->'tasks' AS tasks, completed,
      (created_at AT TIME ZONE 'UTC')::date::text AS saved_on
    FROM actioninbox.plans
    WHERE user_id = ${userId}
    ORDER BY created_at DESC, id DESC
  ` as {
    id: string;
    title: string | null;
    assigned_by: string | null;
    summary: string;
    reply_draft: string;
    tasks: SavedPlan["result"]["tasks"];
    completed: SavedPlan["completed"];
    saved_on: string;
  }[];
  return plans.map((plan) => ({ ...plan, assigned_by: resolveRequester(plan) }));
}

export async function setTask(userId: string, planId: string, index: number, done: boolean) {
  const rows = await database()`
    UPDATE actioninbox.plans
    SET completed = jsonb_set(completed, ARRAY[${String(index)}]::text[], to_jsonb(${done}::boolean))
    WHERE user_id = ${userId} AND id = ${planId}::uuid
      AND jsonb_typeof(result->'tasks'->${index}::integer) = 'object'
      AND (result->'tasks'->${index}::integer->>'review') IS DISTINCT FROM 'pending'
    RETURNING id
  `;
  return rows.length === 1;
}

export async function editSavedTask(userId: string, planId: string, index: number,
  changes: { review: "accepted" } | { due_date: string | null; priority: TaskPriority | null } | null,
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
        completed = CASE WHEN ${remove}::boolean THEN completed - ${String(index)}::text ELSE completed END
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
