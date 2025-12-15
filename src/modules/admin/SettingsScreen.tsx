import { useEffect, useState } from "react";
import { useAppStore } from "../../core/store";
import {
  getProjectSettings,
  updateProjectSettings,
} from "../../core/services/processService";
import type { ProjectSettings } from "../../core/types";

export default function SettingsScreen() {
  const { currentProjectId } = useAppStore();
  const [settings, setSettings] = useState<ProjectSettings | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getProjectSettings(currentProjectId).then((s) => setSettings(s));
  }, [currentProjectId]);

  if (!settings) return <div>Loading...</div>;

  async function save() {
    await updateProjectSettings(currentProjectId, settings);
    setMessage("Saved");
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <div className="section-title">Gate Policy</div>
        <div className="stack">
          <div>LOCK_REPORT</div>
          <select
            className="select"
            value={settings.gatePolicy.LOCK_REPORT}
            onChange={(e) =>
              setSettings({
                ...settings,
                gatePolicy: {
                  ...settings.gatePolicy,
                  LOCK_REPORT: e.target.value as any,
                },
              })
            }
          >
            <option value="OFF">OFF</option>
            <option value="SOFT">SOFT</option>
            <option value="HARD">HARD</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Evidence Policy</div>
        <div className="grid two">
          <label>
            <input
              type="checkbox"
              checked={settings.evidencePolicy.screenshotEnabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  evidencePolicy: {
                    ...settings.evidencePolicy,
                    screenshotEnabled: e.target.checked,
                  },
                })
              }
            />{" "}
            Screenshot enabled
          </label>
          <label>
            Interval (sec)
            <input
              className="input"
              type="number"
              value={settings.evidencePolicy.intervalSec}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  evidencePolicy: {
                    ...settings.evidencePolicy,
                    intervalSec: Number(e.target.value),
                  },
                })
              }
            />
          </label>
          <label>
            Keep keyframes
            <input
              className="input"
              type="number"
              value={settings.evidencePolicy.keepKeyframes}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  evidencePolicy: {
                    ...settings.evidencePolicy,
                    keepKeyframes: Number(e.target.value),
                  },
                })
              }
            />
          </label>
          <label>
            Allow pause
            <input
              type="checkbox"
              checked={settings.evidencePolicy.allowPause}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  evidencePolicy: {
                    ...settings.evidencePolicy,
                    allowPause: e.target.checked,
                  },
                })
              }
            />
          </label>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Process Template</div>
        <div className="list">
          {settings.processTemplate.steps.map((step, idx) => (
            <div key={step.key} className="grid two" style={{ alignItems: "center" }}>
              <div style={{ fontWeight: 700 }}>{step.key}</div>
              <input
                className="input"
                value={step.requiredArtifacts.join(",")}
                onChange={(e) => {
                  const updated = [...settings.processTemplate.steps];
                  updated[idx] = {
                    ...step,
                    requiredArtifacts: e.target.value
                      .split(",")
                      .map((v) => v.trim())
                      .filter(Boolean),
                  };
                  setSettings({
                    ...settings,
                    processTemplate: { steps: updated },
                  });
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <button className="btn" onClick={save}>
        Save Settings
      </button>
      {message && <div className="muted">{message}</div>}
    </div>
  );
}
