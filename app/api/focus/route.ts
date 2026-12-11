import { requireLegacyOwner } from "@/lib/legacy-owner";
import { database } from "@/db/raw";
import { body, daySchema, failure, HttpError, json } from "@/lib/api";
import { type TimerState } from "@/lib/study";
import { z } from "zod";
export async function POST(request: Request) {
  try { await requireLegacyOwner();
    const input = z.discriminatedUnion("action", [z.object({ action: z.literal("start"), taskId: z.string().nullable(), minutes: z.number().int().min(5).max(120), day: daySchema }).strict(), z.object({ action: z.enum(["pause", "resume", "finish", "reset"]), id: z.string().min(1) }).strict()]).parse(await body(request));
    const db = database(), current = await db.prepare("SELECT * FROM focus_timer WHERE slot='main'").first<TimerState>(), now = Date.now();
    if (input.action === "start") {
      if (current) throw new HttpError(409, "Finish or discard your current session first.");
      const task = input.taskId ? await db.prepare("SELECT title FROM tasks WHERE id=?").bind(input.taskId).first<{ title: string }>() : null;
      if (input.taskId && !task) throw new HttpError(404, "That task no longer exists.");
      await db.prepare("INSERT INTO focus_timer (slot,id,taskId,title,durationSeconds,remainingSeconds,status,endsAt,day) VALUES ('main',?,?,?,?,?,'running',?,?)").bind(crypto.randomUUID(), input.taskId, task?.title ?? "Free focus", input.minutes * 60, input.minutes * 60, now + input.minutes * 60000, input.day).run(); return json({ ok: true });
    }
    if (!current || current.id !== input.id) return json({ ok: true, alreadyEnded: true });
    const remaining = current.status === "running" ? Math.max(0, Math.ceil(((current.endsAt ?? now) - now) / 1000)) : current.remainingSeconds;
    if (input.action === "pause" && current.status === "running") await db.prepare("UPDATE focus_timer SET remainingSeconds=?,endsAt=NULL,status='paused' WHERE slot='main' AND id=? AND status='running'").bind(remaining, current.id).run();
    else if (input.action === "resume" && current.status === "paused") await db.prepare("UPDATE focus_timer SET endsAt=?,status='running' WHERE slot='main' AND id=? AND status='paused'").bind(now + remaining * 1000, current.id).run();
    else if (input.action === "reset") await db.prepare("DELETE FROM focus_timer WHERE slot='main' AND id=?").bind(current.id).run();
    else if (input.action === "finish") {
      const elapsed = Math.min(current.durationSeconds, Math.max(0, current.durationSeconds - remaining));
      if (elapsed < 60) throw new HttpError(400, "Focus for at least one minute before saving a session.");
      await db.batch([db.prepare("INSERT OR IGNORE INTO focus_sessions (id,taskId,title,seconds,day,finishedAt) VALUES (?,?,?,?,?,?)").bind(current.id, current.taskId, current.title, elapsed, current.day, new Date(now).toISOString()), db.prepare("DELETE FROM focus_timer WHERE slot='main' AND id=?").bind(current.id)]);
    }
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
