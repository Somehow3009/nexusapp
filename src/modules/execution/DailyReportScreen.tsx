import { useEffect, useState } from "react";
import { useAppStore } from "../../core/store";
import { buildDailyReport, toMarkdown, exportPdf } from "../../core/services/reportService";
import { appDataDir } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";

export default function DailyReportScreen() {
  const { currentProjectId, selectedDate } = useAppStore();
  const [report, setReport] = useState<any>(null);
  const [exportMessage, setExportMessage] = useState("");

  useEffect(() => {
    buildDailyReport(currentProjectId, selectedDate).then(setReport);
  }, [currentProjectId, selectedDate]);

  async function handleExportMarkdown() {
    if (!report) return;
    const md = toMarkdown(report);
    const dir = await appDataDir();
    const path = `${dir}reports-${selectedDate}.md`;
    await invoke("write_text_file", { path, content: md });
    setExportMessage(`Markdown saved to ${path}`);
  }

  async function handleExportPdf() {
    if (!report) return;
    const md = toMarkdown(report);
    const dir = await appDataDir();
    const path = `${dir}reports-${selectedDate}.pdf`;
    await exportPdf(md, path);
    setExportMessage(`PDF saved to ${path}`);
  }

  if (!report) return <div>Loading...</div>;

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="section-title">Daily Report</div>
        <div className="stack">
          <div className="muted">Date {selectedDate}</div>
          <div className="pill">
            Total time {Math.round(report.totalTimeSpentSec / 60)} min
          </div>
          <button className="btn secondary" onClick={handleExportMarkdown}>
            Export Markdown
          </button>
          <button className="btn secondary" onClick={handleExportPdf}>
            Export PDF
          </button>
          {exportMessage && <div className="muted">{exportMessage}</div>}
        </div>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Work Item</th>
              <th>Time</th>
              <th>Summary</th>
              <th>Evidence</th>
            </tr>
          </thead>
          <tbody>
            {report.tasks.map((entry: any) => (
              <tr key={entry.task.id}>
                <td>{entry.task.title}</td>
                <td>{entry.workItem?.title || "-"}</td>
                <td>{Math.round((entry.task.timeSpentSec || 0) / 60)} min</td>
                <td>{entry.task.doneSummary || "-"}</td>
                <td>
                  {entry.evidence.slice(0, 2).map((e: any) => (
                    <div key={e.id}>{e.type}</div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
