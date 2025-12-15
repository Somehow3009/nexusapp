import { appDataDir } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";
import { getDb } from "../../db/connection";
import { EvidencePolicy, EvidenceType } from "../types";
import { v4 as uuid } from "uuid";
import dayjs from "dayjs";
import { eventBus } from "../eventBus";

type ActiveCapture = {
  taskInstanceId: string;
  projectId: string;
  date: string;
  timer?: NodeJS.Timeout;
  running: boolean;
  captureCount: number;
  policy: EvidencePolicy;
};

let active: ActiveCapture | null = null;

async function evidenceDir(projectId: string, date: string, taskId: string) {
  const base = await appDataDir();
  return `${base}evidence/${projectId}/${date}/${taskId}`;
}

async function insertEvidence(
  taskInstanceId: string,
  projectId: string,
  type: EvidenceType,
  uri: string,
  metaJson: Record<string, unknown>,
  isKeyframe: boolean
) {
  const db = await getDb();
  const id = uuid();
  await db.execute(
    "INSERT INTO evidence (id, project_id, task_instance_id, type, uri, meta_json, is_keyframe, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      projectId,
      taskInstanceId,
      type,
      uri,
      JSON.stringify(metaJson),
      isKeyframe ? 1 : 0,
      dayjs().toISOString(),
    ]
  );
  await eventBus.emit("A_EVIDENCE_ADDED", { taskInstanceId });
  return id;
}

async function captureOnce() {
  if (!active || !active.running) return;
  const { projectId, date, taskInstanceId, policy } = active;
  const dir = await evidenceDir(projectId, date, taskInstanceId);
  const fileName = `${Date.now()}.png`;
  const fullPath = `${dir}/${fileName}`;
  await invoke("capture_screenshot", { path: fullPath });
  const shouldKeyframe =
    active.captureCount === 0 ||
    active.captureCount % Math.max(1, Math.floor(policy.keepKeyframes / 2)) ===
      0;
  active.captureCount += 1;
  await insertEvidence(taskInstanceId, projectId, "SCREENSHOT", fullPath, {
    capturedAt: new Date().toISOString(),
  }, shouldKeyframe);
}

export async function startEvidenceCapture(
  taskInstanceId: string,
  projectId: string,
  date: string,
  policy: EvidencePolicy
) {
  stopEvidenceCapture();
  active = {
    taskInstanceId,
    projectId,
    date,
    running: policy.screenshotEnabled,
    captureCount: 0,
    policy,
  };

  if (policy.screenshotEnabled) {
    await captureOnce();
    active.timer = setInterval(() => {
      captureOnce();
    }, policy.intervalSec * 1000);
  }
}

export function pauseEvidenceCapture() {
  if (active && active.policy.allowPause) {
    active.running = false;
  }
}

export function resumeEvidenceCapture() {
  if (active && active.policy.screenshotEnabled) {
    active.running = true;
  }
}

export async function stopEvidenceCapture() {
  if (active?.timer) {
    clearInterval(active.timer);
  }
  if (active) {
    const db = await getDb();
    const last = await db.select<{ id: string }[]>(
      "SELECT id FROM evidence WHERE task_instance_id = ? ORDER BY created_at DESC LIMIT 1",
      [active.taskInstanceId]
    );
    if (last[0]) {
      await db.execute(
        "UPDATE evidence SET is_keyframe = 1 WHERE id = ?",
        [last[0].id]
      );
    }
  }
  active = null;
}

export async function addManualEvidence(
  taskInstanceId: string,
  projectId: string,
  date: string,
  type: EvidenceType,
  value: string
) {
  const dir = await evidenceDir(projectId, date, taskInstanceId);
  let uri = value;
  if (type === "FILE") {
    const fileName = `${uuid()}`;
    const target = `${dir}/${fileName}`;
    await invoke("copy_evidence_file", { from: value, to: target });
    uri = target;
  }
  await insertEvidence(taskInstanceId, projectId, type, uri, { addedBy: "user" }, false);
}
