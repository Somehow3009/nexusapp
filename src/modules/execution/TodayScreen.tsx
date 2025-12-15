import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../../core/store";
import {
  createTaskInstance,
  finishTask,
  getActiveTask,
  listTasksByDate,
  lockTask,
  startTask,
} from "../../core/services/taskService";
import {
  createWorkItem,
  listWorkItems,
} from "../../core/services/workItemService";
import { getProjectSettings } from "../../core/services/processService";
import {
  startEvidenceCapture,
  stopEvidenceCapture,
  pauseEvidenceCapture,
  resumeEvidenceCapture,
} from "../../core/services/evidenceService";
import type { TaskInstance, WorkItem, WorkItemType, StepKey } from "../../core/types";

const stepOrder: StepKey[] = [
  "IDEA",
  "BA",
  "DESIGN",
  "PLAN",
  "DEV",
  "REVIEW",
  "QA",
  "DEPLOY",
  "IMPROVE",
];

const typeOptions: WorkItemType[] = ["FEATURE", "BUG", "TECH", "SPIKE", "DOC"];

export default function TodayScreen() {
  const navigate = useNavigate();
  const { currentProjectId, selectedDate, setDate, currentUserId } = useAppStore();
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [settingsJson, setSettingsJson] = useState<any>(null);
  const [paused, setPaused] = useState(false);
  const [form, setForm] = useState({
    workItemId: "",
    newWorkItemTitle: "",
    newWorkItemType: "FEATURE" as WorkItemType,
    title: "",
    stepKey: "DEV" as StepKey,
    estimateMin: 60,
  });

  const activeTask = useMemo(
    () => tasks.find((t) => t.state === "STARTED") || null,
    [tasks]
  );

  async function refresh() {
    const data = await listTasksByDate(currentProjectId, selectedDate);
    setTasks(data);
    const wi = await listWorkItems(currentProjectId);
    setWorkItems(wi);
    const settings = await getProjectSettings(currentProjectId);
    setSettingsJson(settings);
  }

  useEffect(() => {
    refresh();
  }, [currentProjectId, selectedDate]);

  async function handleAddTodo() {
    let chosenWorkItemId = form.workItemId;
    if (!chosenWorkItemId) {
      const created = await createWorkItem({
        projectId: currentProjectId,
        type: form.newWorkItemType,
        title: form.newWorkItemTitle || form.title || "New Work Item",
        currentStep: form.stepKey,
        createdByUserId: currentUserId,
        description: "",
      });
      chosenWorkItemId = created?.id || "";
    }
    await createTaskInstance({
      projectId: currentProjectId,
      workItemId: chosenWorkItemId,
      ownerUserId: currentUserId,
      date: selectedDate,
      title: form.title || "Todo",
      stepKey: form.stepKey,
      estimateMin: form.estimateMin,
    });
    setForm({ ...form, title: "", newWorkItemTitle: "" });
    await refresh();
  }

  async function handleStart(task: TaskInstance) {
    await startTask(task.id);
    const settings = await getProjectSettings(currentProjectId);
    const policy = settings?.evidencePolicy || {
      screenshotEnabled: false,
      intervalSec: 120,
      keepKeyframes: 4,
      allowPause: true,
    };
    await startEvidenceCapture(task.id, task.projectId, task.date, policy);
    setPaused(false);
    await refresh();
  }

  async function handleDone(task: TaskInstance) {
    const summary = window.prompt("Done summary (required)", task.doneSummary || "");
    if (!summary) return;
    await finishTask(task.id, summary);
    await stopEvidenceCapture();
    await refresh();
  }

  async function handleLock(task: TaskInstance) {
    const result = await lockTask(task.id);
    if (result.blocked) {
      window.alert(`LOCK blocked. Missing artifacts: ${result.missing.join(", ")}`);
      return;
    }
    await refresh();
  }

  function handlePauseToggle() {
    if (!activeTask) return;
    if (paused) {
      resumeEvidenceCapture();
      setPaused(false);
    } else {
      pauseEvidenceCapture();
      setPaused(true);
    }
  }

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="stack">
        <div>
          <div className="muted">Project</div>
          <div className="pill">{currentProjectId}</div>
        </div>
        <div>
          <div className="muted">Date</div>
          <input
            className="input"
            type="date"
            value={selectedDate}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <div className="section-title">Active Task</div>
          {activeTask ? (
            <div>
              <div style={{ fontWeight: 700 }}>{activeTask.title}</div>
              <div className="muted">
                Step {activeTask.stepKey} · {activeTask.state}
              </div>
              <div className="stack" style={{ marginTop: 12 }}>
                <button className="btn secondary" onClick={() => navigate(`/task/${activeTask.id}`)}>
                  Open Report
                </button>
                <button className="btn" onClick={() => handleDone(activeTask)}>
                  DONE
                </button>
                {settingsJson?.evidencePolicy?.allowPause && (
                  <button className="btn secondary" onClick={handlePauseToggle}>
                    {paused ? "Resume Evidence" : "Pause Evidence"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="muted">No active STARTED task.</div>
          )}
        </div>

        <div className="card">
          <div className="section-title">Quick Add Todo</div>
          <div className="grid" style={{ gap: 10 }}>
            <input
              className="input"
              placeholder="Todo title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <select
              className="select"
              value={form.workItemId}
              onChange={(e) => setForm({ ...form, workItemId: e.target.value })}
            >
              <option value="">Create new Work Item</option>
              {workItems.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title} ({w.currentStep})
                </option>
              ))}
            </select>
            {!form.workItemId && (
              <>
                <input
                  className="input"
                  placeholder="New Work Item title"
                  value={form.newWorkItemTitle}
                  onChange={(e) =>
                    setForm({ ...form, newWorkItemTitle: e.target.value })
                  }
                />
                <select
                  className="select"
                  value={form.newWorkItemType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      newWorkItemType: e.target.value as WorkItemType,
                    })
                  }
                >
                  {typeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </>
            )}
            <select
              className="select"
              value={form.stepKey}
              onChange={(e) => setForm({ ...form, stepKey: e.target.value as StepKey })}
            >
              {stepOrder.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              className="input"
              type="number"
              placeholder="Estimate (min)"
              value={form.estimateMin}
              onChange={(e) =>
                setForm({ ...form, estimateMin: Number(e.target.value) })
              }
            />
            <button className="btn" onClick={handleAddTodo}>
              + Todo Today
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Today</div>
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Step</th>
              <th>Estimate</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td>{t.title}</td>
                <td>{t.stepKey}</td>
                <td>{t.estimateMin ? `${t.estimateMin}m` : "-"}</td>
                <td>{t.state}</td>
                <td className="stack">
                  {t.state === "PLANNED" && (
                    <button className="btn" onClick={() => handleStart(t)}>
                      START
                    </button>
                  )}
                  {t.state === "STARTED" && (
                    <button className="btn" onClick={() => handleDone(t)}>
                      DONE
                    </button>
                  )}
                  {t.state === "DONE" && (
                    <button className="btn secondary" onClick={() => handleLock(t)}>
                      LOCK
                    </button>
                  )}
                  <button className="btn secondary" onClick={() => navigate(`/task/${t.id}`)}>
                    Report
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {settingsJson?.evidencePolicy?.allowPause && (
        <div className="muted">
          Evidence capture follows project policy (interval {settingsJson.evidencePolicy.intervalSec}s).
        </div>
      )}
    </div>
  );
}
