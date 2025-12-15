import { getDb } from "../../db/connection";
import { DailyReport, Evidence, TaskInstance, WorkItem } from "../types";
import { invoke } from "@tauri-apps/api/core";
import dayjs from "dayjs";

function mapTask(row: any): TaskInstance {
  return {
    id: row.id,
    projectId: row.project_id,
    workItemId: row.work_item_id,
    ownerUserId: row.owner_user_id,
    date: row.date,
    title: row.title,
    stepKey: row.step_key,
    estimateMin: row.estimate_min,
    state: row.state,
    startAt: row.start_at,
    endAt: row.end_at,
    timeSpentSec: row.time_spent_sec,
    doneSummary: row.done_summary,
    blockers: row.blockers,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWork(row: any): WorkItem {
  return {
    id: row.id,
    projectId: row.project_id,
    type: row.type,
    title: row.title,
    description: row.description,
    currentStep: row.current_step,
    status: row.status,
    externalLink: row.external_link,
    createdByUserId: row.created_by_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function buildDailyReport(
  projectId: string,
  date: string
): Promise<DailyReport> {
  const db = await getDb();
  const tasks = (
    await db.select<any[]>(
      "SELECT * FROM task_instances WHERE project_id = ? AND date = ? AND state IN ('DONE','LOCKED')",
      [projectId, date]
    )
  ).map(mapTask);
  const workItemsMap: Record<string, WorkItem> = {};
  for (const t of tasks) {
    if (!workItemsMap[t.workItemId]) {
      const rows = await db.select<any[]>(
        "SELECT * FROM work_items WHERE id = ?",
        [t.workItemId]
      );
      if (rows[0]) workItemsMap[t.workItemId] = mapWork(rows[0]);
    }
  }
  const entries = [];
  for (const task of tasks) {
    const evidenceRows = await db.select<any[]>(
      "SELECT * FROM evidence WHERE task_instance_id = ? ORDER BY is_keyframe DESC, created_at ASC",
      [task.id]
    );
    const evidence: Evidence[] = evidenceRows.map((e) => ({
      ...e,
      isKeyframe: !!(e.is_keyframe ?? e.isKeyframe),
      metaJson: JSON.parse(e.meta_json || "{}"),
    }));
    entries.push({
      task,
      workItem: workItemsMap[task.workItemId],
      evidence,
    });
  }

  return {
    date,
    totalTimeSpentSec: tasks.reduce(
      (acc, t) => acc + (t.timeSpentSec || 0),
      0
    ),
    tasks: entries,
  };
}

export function toMarkdown(report: DailyReport) {
  const lines: string[] = [];
  lines.push(`# Daily Report (${report.date})`);
  lines.push(`Total time: ${Math.round(report.totalTimeSpentSec / 60)} minutes`);
  lines.push("");
  for (const entry of report.tasks) {
    lines.push(`## ${entry.task.title}`);
    lines.push(
      `- Work Item: ${entry.workItem?.title || "N/A"} (${entry.task.stepKey})`
    );
    lines.push(`- Time spent: ${Math.round((entry.task.timeSpentSec || 0) / 60)} min`);
    lines.push(`- Summary: ${entry.task.doneSummary || "-"}`);
    if (entry.task.blockers) {
      lines.push(`- Blockers: ${entry.task.blockers}`);
    }
    if (entry.evidence.length > 0) {
      lines.push(`- Evidence:`);
      for (const e of entry.evidence.slice(0, 3)) {
        lines.push(`  - ${e.type}: ${e.uri}${e.isKeyframe ? " (keyframe)" : ""}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

export async function exportPdf(content: string, targetPath: string) {
  await invoke("generate_pdf", { content, path: targetPath });
}
