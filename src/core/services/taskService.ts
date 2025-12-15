import { getDb } from "../../db/connection";
import { eventBus } from "../eventBus";
import { TaskInstance, TaskState } from "../types";
import { v4 as uuid } from "uuid";
import dayjs from "dayjs";
import { evaluateGate } from "./processService";

function mapTask(row: any): TaskInstance {
  return {
    id: row.id,
    projectId: row.project_id ?? row.projectId,
    workItemId: row.work_item_id ?? row.workItemId,
    ownerUserId: row.owner_user_id ?? row.ownerUserId,
    date: row.date,
    title: row.title,
    stepKey: row.step_key ?? row.stepKey,
    estimateMin: row.estimate_min ?? row.estimateMin,
    state: row.state,
    startAt: row.start_at ?? row.startAt,
    endAt: row.end_at ?? row.endAt,
    timeSpentSec: row.time_spent_sec ?? row.timeSpentSec,
    doneSummary: row.done_summary ?? row.doneSummary,
    blockers: row.blockers,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
  };
}

export async function listTasksByDate(projectId: string, date: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM task_instances WHERE project_id = ? AND date = ? ORDER BY created_at ASC",
    [projectId, date]
  );
  return rows.map(mapTask);
}

export async function getTask(taskId: string): Promise<TaskInstance | null> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM task_instances WHERE id = ?",
    [taskId]
  );
  return rows[0] ? mapTask(rows[0]) : null;
}

export async function createTaskInstance(input: {
  projectId: string;
  workItemId: string;
  ownerUserId: string;
  date: string;
  title: string;
  stepKey: string;
  estimateMin?: number | null;
}) {
  const db = await getDb();
  const id = uuid();
  const now = dayjs().toISOString();
  await db.execute(
    "INSERT INTO task_instances (id, project_id, work_item_id, owner_user_id, date, title, step_key, estimate_min, state, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PLANNED', ?, ?)",
    [
      id,
      input.projectId,
      input.workItemId,
      input.ownerUserId,
      input.date,
      input.title,
      input.stepKey,
      input.estimateMin ?? null,
      now,
      now,
    ]
  );
  return await getTask(id);
}

export async function getActiveTask(projectId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM task_instances WHERE project_id = ? AND state = 'STARTED' ORDER BY start_at DESC LIMIT 1",
    [projectId]
  );
  return rows[0] ? mapTask(rows[0]) : null;
}

async function updateState(taskId: string, state: TaskState, extra: any = {}) {
  const db = await getDb();
  const now = dayjs().toISOString();
  const sets: string[] = ["state = ?", "updated_at = ?"];
  const values: any[] = [state, now];
  for (const [key, value] of Object.entries(extra)) {
    sets.push(`${key} = ?`);
    values.push(value);
  }
  values.push(taskId);
  await db.execute(
    `UPDATE task_instances SET ${sets.join(", ")} WHERE id = ?`,
    values
  );
  return getTask(taskId);
}

export async function startTask(taskId: string) {
  const task = await getTask(taskId);
  if (!task) throw new Error("Task not found");
  const active = await getActiveTask(task.projectId);
  if (active && active.id !== taskId) {
    throw new Error("Another task is already STARTED for this project");
  }
  const started = await updateState(taskId, "STARTED", {
    start_at: dayjs().toISOString(),
  });
  await eventBus.emit("A_TASK_INSTANCE_STARTED", { taskInstanceId: taskId });
  return started;
}

export async function finishTask(
  taskId: string,
  doneSummary: string,
  blockers?: string | null
) {
  const task = await getTask(taskId);
  if (!task) throw new Error("Task not found");
  const startAt = task.startAt || dayjs(task.date).hour(9).toISOString();
  const endAt = dayjs().toISOString();
  const timeSpentSec = dayjs(endAt).diff(dayjs(startAt), "second");
  const updated = await updateState(taskId, "DONE", {
    done_summary: doneSummary,
    blockers: blockers ?? null,
    end_at: endAt,
    time_spent_sec: timeSpentSec,
  });
  await eventBus.emit("A_TASK_INSTANCE_DONE", { taskInstanceId: taskId });
  return updated;
}

export async function lockTask(taskId: string) {
  const task = await getTask(taskId);
  if (!task) throw new Error("Task not found");
  const gate = await evaluateGate(
    task.projectId,
    "LOCK_REPORT",
    task.workItemId,
    task.id
  );
  if (!gate.allowed) {
    return { blocked: true, missing: gate.missing };
  }
  const updated = await updateState(taskId, "LOCKED");
  await eventBus.emit("A_REPORT_LOCKED", { taskInstanceId: taskId });
  return { blocked: false, task: updated };
}

export async function listTaskEvidence(taskId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM evidence WHERE task_instance_id = ? ORDER BY created_at ASC",
    [taskId]
  );
  return rows.map((row) => ({
    ...row,
    isKeyframe: !!(row.is_keyframe ?? row.isKeyframe),
    metaJson: JSON.parse(row.meta_json || "{}"),
  }));
}

export async function listTasksByWorkItem(workItemId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM task_instances WHERE work_item_id = ? ORDER BY date DESC",
    [workItemId]
  );
  return rows.map(mapTask);
}
