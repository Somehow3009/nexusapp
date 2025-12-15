import { getDb } from "../../db/connection";
import { Artifact, ArtifactType, ArtifactValueType, StepKey } from "../types";
import { v4 as uuid } from "uuid";
import dayjs from "dayjs";

function map(row: any): Artifact {
  return {
    id: row.id,
    projectId: row.project_id,
    workItemId: row.work_item_id,
    stepKey: row.step_key,
    type: row.type,
    valueType: row.value_type,
    value: row.value,
    createdByUserId: row.created_by_user_id,
    createdAt: row.created_at,
  };
}

export async function listArtifacts(workItemId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM artifacts WHERE work_item_id = ? ORDER BY created_at DESC",
    [workItemId]
  );
  return rows.map(map);
}

export async function addArtifact(input: {
  projectId: string;
  workItemId: string;
  stepKey: StepKey;
  type: ArtifactType;
  valueType: ArtifactValueType;
  value: string;
  createdByUserId: string;
}) {
  const db = await getDb();
  const id = uuid();
  await db.execute(
    "INSERT INTO artifacts (id, project_id, work_item_id, step_key, type, value_type, value, created_by_user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      input.projectId,
      input.workItemId,
      input.stepKey,
      input.type,
      input.valueType,
      input.value,
      input.createdByUserId,
      dayjs().toISOString(),
    ]
  );
  return id;
}
