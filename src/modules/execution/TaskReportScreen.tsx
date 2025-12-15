import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAppStore } from "../../core/store";
import { addManualEvidence } from "../../core/services/evidenceService";
import { getTask, listTaskEvidence } from "../../core/services/taskService";
import { getWorkItemById } from "../../core/services/workItemService";
import { getComplianceForWorkItem } from "../../core/services/processService";
import type { Evidence, TaskInstance, WorkItem } from "../../core/types";

export default function TaskReportScreen() {
  const { id } = useParams();
  const { currentProjectId, selectedDate } = useAppStore();
  const [task, setTask] = useState<TaskInstance | null>(null);
  const [workItem, setWorkItem] = useState<WorkItem | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [compliance, setCompliance] = useState<any>(null);
  const [form, setForm] = useState({ link: "", note: "", filePath: "" });

  async function refresh() {
    if (!id) return;
    const t = await getTask(id);
    setTask(t);
    if (t) {
      const wi = await getWorkItemById(t.workItemId);
      setWorkItem(wi);
      const ev = await listTaskEvidence(id);
      setEvidence(ev as any);
      const comp = wi ? await getComplianceForWorkItem(wi.id) : null;
      setCompliance(comp);
    }
  }

  useEffect(() => {
    refresh();
  }, [id, currentProjectId, selectedDate]);

  async function handleAdd(type: "LINK" | "NOTE" | "FILE", value: string) {
    if (!task) return;
    await addManualEvidence(task.id, task.projectId, task.date, type, value);
    setForm({ link: "", note: "", filePath: "" });
    await refresh();
  }

  if (!task) return <div>Loading...</div>;

  const badgeClass =
    compliance?.status === "PASS"
      ? "badge pass"
      : compliance?.status === "FAIL"
      ? "badge fail"
      : "badge warn";

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="stack" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="section-title">{task.title}</div>
            <div className="muted">
              {task.state} · Step {task.stepKey} · {workItem?.title}
            </div>
          </div>
          {compliance && (
            <div className={badgeClass}>
              Compliance {compliance.status}
              {compliance.missingArtifactsJson?.length > 0 &&
                `: missing ${compliance.missingArtifactsJson.join(", ")}`}
            </div>
          )}
        </div>
        <div className="grid two" style={{ marginTop: 12 }}>
          <div>
            <div className="muted">Time spent</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>
              {Math.round((task.timeSpentSec || 0) / 60)} min
            </div>
          </div>
          <div>
            <div className="muted">Summary</div>
            <div>{task.doneSummary || "Not provided"}</div>
          </div>
          {task.blockers && (
            <div>
              <div className="muted">Blockers</div>
              <div>{task.blockers}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Evidence</div>
        <div className="list">
          {evidence.map((e) => (
            <div key={e.id} className="stack">
              <div className="pill">{e.type}</div>
              <div>{e.uri}</div>
              {e.isKeyframe && <div className="badge pass">Keyframe</div>}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Add Evidence</div>
        <div className="grid two">
          <div>
            <input
              className="input"
              placeholder="Link"
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
            />
            <button className="btn" onClick={() => handleAdd("LINK", form.link)}>
              Add Link
            </button>
          </div>
          <div>
            <textarea
              className="textarea"
              placeholder="Note"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
            <button className="btn" onClick={() => handleAdd("NOTE", form.note)}>
              Add Note
            </button>
          </div>
          <div>
            <input
              className="input"
              placeholder="File path"
              value={form.filePath}
              onChange={(e) => setForm({ ...form, filePath: e.target.value })}
            />
            <button className="btn" onClick={() => handleAdd("FILE", form.filePath)}>
              Add File
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
