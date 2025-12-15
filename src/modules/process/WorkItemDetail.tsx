import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAppStore } from "../../core/store";
import {
  changeWorkItemStep,
  getComplianceForWorkItem,
  getProjectSettings,
} from "../../core/services/processService";
import { getWorkItemById } from "../../core/services/workItemService";
import { listArtifacts, addArtifact } from "../../core/services/artifactService";
import { listTasksByWorkItem } from "../../core/services/taskService";
import type {
  Artifact,
  ArtifactType,
  ArtifactValueType,
  StepKey,
  WorkItem,
} from "../../core/types";

export default function WorkItemDetail() {
  const { id } = useParams();
  const { currentUserId } = useAppStore();
  const [workItem, setWorkItem] = useState<WorkItem | null>(null);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [compliance, setCompliance] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [template, setTemplate] = useState<any>(null);
  const [form, setForm] = useState<{
    type: ArtifactType;
    valueType: ArtifactValueType;
    value: string;
  }>({
    type: "REQ_SUMMARY",
    valueType: "LINK",
    value: "",
  });

  async function refresh() {
    if (!id) return;
    const wi = await getWorkItemById(id);
    setWorkItem(wi);
    if (wi) {
      const arts = await listArtifacts(wi.id);
      setArtifacts(arts);
      const comp = await getComplianceForWorkItem(wi.id);
      setCompliance(comp);
      const ts = await listTasksByWorkItem(wi.id);
      setTasks(ts);
      const settings = await getProjectSettings(wi.projectId);
      setTemplate(settings?.processTemplate);
    }
  }

  useEffect(() => {
    refresh();
  }, [id]);

  async function handleStepChange(step: StepKey) {
    if (!workItem) return;
    await changeWorkItemStep(workItem.id, step);
    await refresh();
  }

  async function handleAddArtifact() {
    if (!workItem) return;
    await addArtifact({
      projectId: workItem.projectId,
      workItemId: workItem.id,
      stepKey: workItem.currentStep,
      type: form.type,
      valueType: form.valueType,
      value: form.value,
      createdByUserId: currentUserId,
    });
    setForm({ ...form, value: "" });
    await refresh();
  }

  if (!workItem) return <div>Loading...</div>;

  const required =
    template?.steps.find((s: any) => s.key === workItem.currentStep)
      ?.requiredArtifacts || [];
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
            <div className="section-title">{workItem.title}</div>
            <div className="muted">
              {workItem.type} · {workItem.status}
            </div>
          </div>
          {compliance && (
            <div className={badgeClass}>
              {compliance.status}
              {compliance.missingArtifactsJson?.length
                ? ` · missing ${compliance.missingArtifactsJson.join(", ")}`
                : ""}
            </div>
          )}
        </div>
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="muted">Step</div>
          <select
            className="select"
            value={workItem.currentStep}
            onChange={(e) => handleStepChange(e.target.value as StepKey)}
          >
            {template?.steps?.map((s: any) => (
              <option key={s.key} value={s.key}>
                {s.key}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Artifacts</div>
        <div className="muted">Required: {required.join(", ") || "None"}</div>
        <div className="list" style={{ marginTop: 8 }}>
          {artifacts.map((a) => (
            <div key={a.id} className="stack">
              <div className="pill">{a.type}</div>
              <div>{a.value}</div>
              <div className="muted">{a.stepKey}</div>
            </div>
          ))}
        </div>
        <div className="grid two" style={{ marginTop: 12 }}>
          <select
            className="select"
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value as ArtifactType })
            }
          >
            {[
              "REQ_SUMMARY",
              "USER_STORY",
              "FLOW",
              "ERD",
              "API_SPEC",
              "BACKLOG_LINK",
              "PR_LINK",
              "PR_APPROVED",
              "TEST_REPORT_OR_BUGS",
              "RELEASE_NOTE",
              "RETRO_NOTE",
            ].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={form.valueType}
            onChange={(e) =>
              setForm({ ...form, valueType: e.target.value as ArtifactValueType })
            }
          >
            <option value="LINK">LINK</option>
            <option value="FILE">FILE</option>
            <option value="TEXT">TEXT</option>
          </select>
          <input
            className="input"
            placeholder="Value"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
          />
          <button className="btn" onClick={handleAddArtifact}>
            Add Artifact
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Execution</div>
        <div className="list">
          {tasks.map((t) => (
            <div key={t.id} className="stack">
              <div style={{ fontWeight: 700 }}>{t.title}</div>
              <div className="muted">
                {t.date} · {t.state}
              </div>
              <Link to={`/task/${t.id}`} className="btn secondary">
                View
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
