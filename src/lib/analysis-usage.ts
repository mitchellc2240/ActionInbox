import { randomUUID } from "node:crypto";
import { database } from "./workspace-db";
import { usagePeriod } from "./plan-options";

export async function monthlyUsage(userId: string) {
  const { month, reset } = usagePeriod();
  const [row] = await database()`SELECT attempts FROM actioninbox.monthly_analysis_usage WHERE user_id = ${userId} AND usage_month = ${month}::date`;
  return { used: Number(row?.attempts ?? 0), reset };
}

// Both caps and the reservation commit together. A failed cap rolls back every increment.
export async function reserveAnalysis(userId: string, limit: number) {
  const sql = database();
  const id = randomUUID();
  const { day, month } = usagePeriod();
  try {
    await sql.transaction([
      sql`WITH global_attempt AS (
        INSERT INTO actioninbox.analysis_global_usage AS usage (usage_day, attempts) VALUES (${day}::date, 1)
        ON CONFLICT (usage_day) DO UPDATE SET attempts = usage.attempts + 1 WHERE usage.attempts < 200 RETURNING usage_day
      ), account_attempt AS (
        INSERT INTO actioninbox.monthly_analysis_usage AS usage (user_id, usage_month, attempts)
        SELECT ${userId}, ${month}::date, 1 FROM global_attempt
        ON CONFLICT (user_id, usage_month) DO UPDATE SET attempts = usage.attempts + 1 WHERE usage.attempts < ${limit}
        RETURNING user_id
      )
      INSERT INTO actioninbox.analysis_reservations (id, user_id, usage_month, usage_day)
      SELECT ${id}::uuid, user_id, ${month}::date, ${day}::date FROM account_attempt`,
      // Division by zero aborts the transaction if either limit prevented the reservation.
      sql`SELECT 1 / count(*)::integer AS reserved FROM actioninbox.analysis_reservations WHERE id = ${id}::uuid`,
    ]);
    return id;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "22012") return null;
    throw error;
  }
}

export async function releaseAnalysis(userId: string, reservation: string) {
  await database()`WITH released AS (
    DELETE FROM actioninbox.analysis_reservations WHERE id = ${reservation}::uuid AND user_id = ${userId}
    RETURNING user_id, usage_month, usage_day
  ), global_release AS (
    UPDATE actioninbox.analysis_global_usage AS usage SET attempts = GREATEST(0, usage.attempts - 1)
    FROM released WHERE usage.usage_day = released.usage_day RETURNING usage.usage_day
  )
  UPDATE actioninbox.monthly_analysis_usage AS usage SET attempts = GREATEST(0, usage.attempts - 1)
  FROM released JOIN global_release USING (usage_day)
  WHERE usage.user_id = released.user_id AND usage.usage_month = released.usage_month`;
}
