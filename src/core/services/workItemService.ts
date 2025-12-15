import { getDb } from "../../db/connection";
import { WorkItem, WorkItemType, StepKey, WorkStatus } from "../types";
import { v4 as uuid } from "uuid";
import dayjs from "dayjs";

function map(row: any): WorkItem {
  return {
    id: row.id,
    projectId: row.project_id ?? row.projectId,
    type: row.type,
    title: row.title,
    description: row.description,
    currentStep: row.current_step ?? row.currentStep,
    status: row.status,
    externalLink: row.external_link ?? row.externalLink,
    createdByUserId: row.created_by_user_id ?? row.createdByUserId,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
  };
}

export async function listWorkItems(projectId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM work_items WHERE project_id = ? ORDER BY updated_at DESC",
    [projectId]
  );
  return rows.map(map);
}

export async function getWorkItemById(id: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM work_items WHERE id = ?",
    [id]
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function createWorkItem(input: {
  projectId: string;
  type: WorkItemType;
  title: string;
  description?: string;
  currentStep: StepKey;
  status?: WorkStatus;
  externalLink?: string;
  createdByUserId: string;
}) {
  const db = await getDb();
  const id = uuid();
  const now = dayjs().toISOString();
  await db.execute(
    "INSERT INTO work_items (id, project_id, type, title, description, current_step, status, external_link, created_by_user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      input.projectId,
      input.type,
      input.title,
      input.description ?? "",
      input.currentStep,
      input.status ?? "OPEN",
      input.externalLink ?? null,
      input.createdByUserId,
      now,
      now,
    ]
  );
  return await getWorkItemById(id);
}
