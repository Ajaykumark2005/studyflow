import { requireLegacyOwner } from "@/lib/legacy-owner";
import { database } from "@/db/raw";
import { body, daySchema, failure, HttpError, json } from "@/lib/api";
import { buildPlan, type Task } from "@/lib/study";
import { z } from "zod";
export async function POST(request: Request) {
  try { await requireLegacyOwner();
    const input = z.object({ day: daySchema, startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), availableMinutes: z.number().int().min(15).max(480) }).strict().parse(await body(request));
    const tasks = await database().prepare("SELECT * FROM tasks WHERE completedAt IS NULL").all<Task>();
    if (!tasks.results.length) throw new HttpError(400, "Add an unfinished task before creating a plan.");
    let plan; try { plan = buildPlan(tasks.results, input.day, input.startTime, input.availableMinutes); } catch (error) { throw new HttpError(400, (error as Error).message); }
    await database().prepare("INSERT INTO daily_plans (day,data,createdAt) VALUES (?,?,?) ON CONFLICT(day) DO UPDATE SET data=excluded.data,createdAt=excluded.createdAt").bind(plan.day, JSON.stringify(plan), new Date().toISOString()).run(); return json({ plan });
  } catch (error) { return failure(error); }
}
