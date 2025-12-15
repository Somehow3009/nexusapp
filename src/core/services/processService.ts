import { getDb } from "../../db/connection";
import {
  ArtifactType,
  ComplianceRecord,
  ComplianceStatus,
  GateMode,
  GatePoint,
  ProcessTemplate,
  Project,
  ProjectSettings,
  StepKey,
  WorkItem,
} from "../types";
import { eventBus } from "../eventBus";
import { v4 as uuid } from "uuid";

async function getProject(projectId: string): Promise<Project | null> {
  const db = await getDb();
  const rows = await db.select<Project[]>(
    "SELECT * FROM projects WHERE id = ?",
    [projectId]
  );
  if (!rows[0]) return null;
  const project = rows[0];
  return {
    ...project,
    settingsJson: JSON.parse((project as any).settings_json || project.settingsJson),
  } as unknown as Project;
}

export async function getProjectSettings(
  projectId: string
): Promise<ProjectSettings | null> {
  const project = await getProject(projectId);
  return project?.settingsJson ?? null;
}

export async function updateProjectSettings(
  projectId: string,
  settings: ProjectSettings
) {
  const db = await getDb();
  await db.execute(
    "UPDATE projects SET settings_json = ?, updated_at = datetime('now') WHERE id = ?",
    [JSON.stringify(settings), projectId]
  );
}

async function getWorkItem(workItemId: string): Promise<WorkItem | null> {
  const db = await getDb();
  const rows = await db.select<WorkItem[]>(
    "SELECT * FROM work_items WHERE id = ?",
    [workItemId]
  );
  return rows[0] || null;
}

export async function getRequiredArtifactsForStep(
  projectId: string,
  stepKey: StepKey
): Promise<ArtifactType[]> {
  const settings = await getProjectSettings(projectId);
  const template: ProcessTemplate | undefined = settings?.processTemplate;
  const step = template?.steps.find((s) => s.key === stepKey);
  return step?.requiredArtifacts || [];
}

export async function computeCompliance(
  projectId: string,
  workItemId: string
): Promise<ComplianceRecord> {
  const db = await getDb();
  const workItem = await getWorkItem(workItemId);
  if (!workItem) {
    throw new Error("Work item not found");
  }
  const required = await getRequiredArtifactsForStep(
    projectId,
    workItem.currentStep
  );
  const existing = await db.select<{ type: string }[]>(
    "SELECT type FROM artifacts WHERE work_item_id = ? AND step_key = ?",
    [workItemId, workItem.currentStep]
  );
  const missing = required.filter(
    (req) => !existing.some((r) => r.type === req)
  );
  const settings = await getProjectSettings(projectId);
  const gateMode =
    settings?.gatePolicy?.LOCK_REPORT === "HARD" ? "HARD" : settings?.gatePolicy?.LOCK_REPORT || "SOFT";
  const status: ComplianceStatus =
    missing.length === 0 ? "PASS" : gateMode === "HARD" ? "FAIL" : "WARN";

  const record: ComplianceRecord = {
    id: uuid(),
    projectId,
    workItemId,
    stepKey: workItem.currentStep,
    status,
    missingArtifactsJson: missing,
    notes: null,
    updatedAt: new Date().toISOString(),
  };

  await db.execute(
    "DELETE FROM compliance_records WHERE work_item_id = ?",
    [workItemId]
  );
  await db.execute(
    "INSERT INTO compliance_records (id, project_id, work_item_id, step_key, status, missing_artifacts_json, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      record.id,
      record.projectId,
      record.workItemId,
      record.stepKey,
      record.status,
      JSON.stringify(record.missingArtifactsJson),
      record.notes,
      record.updatedAt,
    ]
  );

  await eventBus.emit("B_COMPLIANCE_UPDATED", { workItemId });
  return record;
}

export async function changeWorkItemStep(
  workItemId: string,
  stepKey: StepKey
) {
  const db = await getDb();
  await db.execute(
    "UPDATE work_items SET current_step = ?, updated_at = datetime('now') WHERE id = ?",
    [stepKey, workItemId]
  );
  const updated = await getWorkItem(workItemId);
  if (updated) {
    await computeCompliance(updated.projectId, workItemId);
  }
}

export async function evaluateGate(
  projectId: string,
  gatePoint: GatePoint,
  workItemId: string,
  taskInstanceId?: string
): Promise<{ allowed: boolean; missing: ArtifactType[] }> {
  const settings = await getProjectSettings(projectId);
  const mode: GateMode = settings?.gatePolicy?.[gatePoint] || "OFF";
  if (mode === "OFF") return { allowed: true, missing: [] };

  const compliance = await computeCompliance(projectId, workItemId);
  const missing = compliance.missingArtifactsJson;
  if (mode === "HARD" && missing.length > 0) {
    await eventBus.emit("B_GATE_BLOCKED", {
      taskInstanceId: taskInstanceId || workItemId,
      reason: "Missing required artifacts",
    });
    return { allowed: false, missing };
  }
  return { allowed: true, missing };
}

export async function getComplianceForWorkItem(workItemId: string) {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM compliance_records WHERE work_item_id = ? ORDER BY updated_at DESC LIMIT 1",
    [workItemId]
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    projectId: rows[0].project_id,
    workItemId: rows[0].work_item_id,
    stepKey: rows[0].step_key,
    status: rows[0].status,
    missingArtifactsJson: JSON.parse(rows[0].missing_artifacts_json || "[]"),
    notes: rows[0].notes,
    updatedAt: rows[0].updated_at,
  };
}

export function registerProcessEngine() {
  eventBus.on("A_TASK_INSTANCE_DONE", async ({ taskInstanceId }) => {
    const db = await getDb();
    const rows = await db.select<{ work_item_id: string; project_id: string }[]>(
      "SELECT work_item_id, project_id FROM task_instances WHERE id = ?",
      [taskInstanceId]
    );
    const row = rows[0];
    if (row) {
      await computeCompliance(row.project_id, row.work_item_id);
    }
  });

  eventBus.on("A_REPORT_LOCKED", async ({ taskInstanceId }) => {
    const db = await getDb();
    const rows = await db.select<{ work_item_id: string; project_id: string }[]>(
      "SELECT work_item_id, project_id FROM task_instances WHERE id = ?",
      [taskInstanceId]
    );
    const row = rows[0];
    if (row) {
      await computeCompliance(row.project_id, row.work_item_id);
    }
  });
}
