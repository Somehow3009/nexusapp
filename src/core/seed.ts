import type Database from "@tauri-apps/plugin-sql";

export async function seedDefaults(db: Database) {
  const rows = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM projects"
  );
  if (rows[0]?.count === 0) {
    // Migrations also seed, but ensure at least one project exists.
    await db.execute(
      "INSERT INTO projects (id, name, settings_json, created_at, updated_at) VALUES (?, ?, ?, datetime('now'), datetime('now'))",
      [
        "00000000-0000-0000-0000-000000000000",
        "Default Project",
        JSON.stringify({
          gatePolicy: {
            LOCK_REPORT: "SOFT",
            APPROVE_RELEASE: "SOFT",
          },
          evidencePolicy: {
            screenshotEnabled: true,
            intervalSec: 90,
            keepKeyframes: 6,
            allowPause: true,
          },
          processTemplate: {
            steps: [
              { key: "IDEA", requiredArtifacts: [] },
              { key: "BA", requiredArtifacts: ["REQ_SUMMARY"] },
              { key: "DESIGN", requiredArtifacts: ["ERD"] },
              { key: "PLAN", requiredArtifacts: ["BACKLOG_LINK"] },
              { key: "DEV", requiredArtifacts: ["PR_LINK"] },
              { key: "REVIEW", requiredArtifacts: ["PR_APPROVED"] },
              { key: "QA", requiredArtifacts: ["TEST_REPORT_OR_BUGS"] },
              { key: "DEPLOY", requiredArtifacts: ["RELEASE_NOTE"] },
              { key: "IMPROVE", requiredArtifacts: ["RETRO_NOTE"] },
            ],
          },
        }),
      ]
    );
  }
}
