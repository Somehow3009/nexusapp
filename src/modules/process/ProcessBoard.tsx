import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../../core/store";
import { listWorkItems } from "../../core/services/workItemService";
import { getComplianceForWorkItem } from "../../core/services/processService";
import type { WorkItem, StepKey } from "../../core/types";

const columns: StepKey[] = [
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

type BoardCard = WorkItem & {
  compliance?: {
    status: string;
    missing: string[];
  };
};

export default function ProcessBoard() {
  const { currentProjectId } = useAppStore();
  const [items, setItems] = useState<BoardCard[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      const data = await listWorkItems(currentProjectId);
      const enriched: BoardCard[] = [];
      for (const wi of data) {
        const comp = await getComplianceForWorkItem(wi.id);
        enriched.push({
          ...wi,
          compliance: comp
            ? {
                status: comp.status,
                missing: comp.missingArtifactsJson || [],
              }
            : undefined,
        });
      }
      setItems(enriched);
    }
    load();
  }, [currentProjectId]);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="stack">
        <div className="section-title">Process Board</div>
      </div>
      <div
        className="grid"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}
      >
        {columns.map((col) => (
          <div key={col} className="card">
            <div className="section-title">{col}</div>
            <div className="list">
              {items
                .filter((i) => i.currentStep === col)
                .map((item) => {
                  const status = item.compliance?.status || "PASS";
                  const badgeClass =
                    status === "PASS"
                      ? "badge pass"
                      : status === "FAIL"
                      ? "badge fail"
                      : "badge warn";
                  return (
                    <div
                      key={item.id}
                      className="card"
                      style={{
                        padding: 12,
                        borderColor: "#e2e8f0",
                        cursor: "pointer",
                      }}
                      onClick={() => navigate(`/workitem/${item.id}`)}
                    >
                      <div style={{ fontWeight: 700 }}>{item.title}</div>
                      <div className="muted">
                        {item.type} · {item.status}
                      </div>
                      <div className={badgeClass} style={{ marginTop: 8 }}>
                        {status}
                        {item.compliance?.missing?.slice(0, 2).length
                          ? ` · missing ${item.compliance?.missing
                              ?.slice(0, 2)
                              .join(", ")}`
                          : ""}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
