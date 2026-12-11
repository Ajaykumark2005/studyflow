import { requireLegacyOwner } from "@/lib/legacy-owner";
import { database } from "@/db/raw";
import { body, daySchema, failure, json } from "@/lib/api";
import { starterTasks } from "@/lib/study";
import { z } from "zod";
export async function GET() {
  try { await requireLegacyOwner();
    const db = database(); const results = await db.batch<Record<string, unknown>>([
      db.prepare("SELECT * FROM tasks ORDER BY dueDate, createdAt"), db.prepare("SELECT * FROM focus_sessions ORDER BY finishedAt DESC"),
      db.prepare("SELECT * FROM focus_timer WHERE slot = 'main'"), db.prepare("SELECT * FROM daily_plans ORDER BY day DESC LIMIT 30"), db.prepare("SELECT value FROM workspace_settings WHERE key = 'weeklyGoal'"),
    ]);
    return json({ tasks: results[0].results, sessions: results[1].results, timer: results[2].results[0] ?? null, plans: results[3].results.map(p => ({ ...JSON.parse(p.data as string), createdAt: p.createdAt })), weeklyGoal: Number(results[4].results[0]?.value ?? 600), serverNow: Date.now() });
  } catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  try { await requireLegacyOwner();
    const input = z.object({ day: daySchema }).strict().parse(await body(request)), db = database();
    // Atomic, one-time samples: deletions are never re-seeded on the next visit.
    const commands = starterTasks(input.day).map(t => db.prepare("INSERT OR IGNORE INTO tasks (id,title,subject,notes,dueDate,minutes,priority,createdAt) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM workspace_settings WHERE key = 'initialized')").bind(t.id, t.title, t.subject, t.notes, t.dueDate, t.minutes, t.priority, t.createdAt));
    commands.push(db.prepare("INSERT OR IGNORE INTO workspace_settings (key,value) VALUES ('initialized','1')")); await db.batch(commands); return json({ ok: true });
  } catch (error) { return failure(error); }
}
export async function PATCH(request: Request) {
  try { await requireLegacyOwner(); const input = z.object({ weeklyGoal: z.number().int().min(60).max(3600) }).strict().parse(await body(request)); await database().prepare("INSERT INTO workspace_settings (key,value) VALUES ('weeklyGoal',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(input.weeklyGoal)).run(); return json({ ok: true }); } catch (error) { return failure(error); }
}
