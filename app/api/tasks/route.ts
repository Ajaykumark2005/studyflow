import { requireLegacyOwner } from "@/lib/legacy-owner";
import { database } from "@/db/raw";
import { body, daySchema, failure, HttpError, json, taskSchema } from "@/lib/api";
import { z } from "zod";
export async function POST(request: Request) {
  try { await requireLegacyOwner(); const input = taskSchema.parse(await body(request)); const task = { ...input, id: crypto.randomUUID(), completedAt: null, completedDay: null, createdAt: new Date().toISOString() }; await database().prepare("INSERT INTO tasks (id,title,subject,notes,dueDate,minutes,priority,createdAt) VALUES (?,?,?,?,?,?,?,?)").bind(task.id, task.title, task.subject, task.notes, task.dueDate, task.minutes, task.priority, task.createdAt).run(); return json({ task }, 201); } catch (error) { return failure(error); }
}
export async function PATCH(request: Request) {
  try { await requireLegacyOwner();
    const input = z.discriminatedUnion("action", [z.object({ id: z.string().min(1), action: z.literal("edit"), task: taskSchema }).strict(), z.object({ id: z.string().min(1), action: z.literal("complete"), completed: z.boolean(), day: daySchema }).strict()]).parse(await body(request)), db = database();
    const result = input.action === "complete" ? await db.prepare("UPDATE tasks SET completedAt=?, completedDay=? WHERE id=?").bind(input.completed ? new Date().toISOString() : null, input.completed ? input.day : null, input.id).run() : await db.prepare("UPDATE tasks SET title=?,subject=?,notes=?,dueDate=?,minutes=?,priority=? WHERE id=?").bind(input.task.title, input.task.subject, input.task.notes, input.task.dueDate, input.task.minutes, input.task.priority, input.id).run();
    if (!result.meta.changes) throw new HttpError(404, "This task no longer exists. Refresh your workspace."); return json({ ok: true });
  } catch (error) { return failure(error); }
}
export async function DELETE(request: Request) { try { await requireLegacyOwner(); const { id } = z.object({ id: z.string().min(1) }).strict().parse(await body(request)); await database().prepare("DELETE FROM tasks WHERE id=?").bind(id).run(); return json({ ok: true }); } catch (error) { return failure(error); } }
