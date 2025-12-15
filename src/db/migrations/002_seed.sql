INSERT INTO users (id, display_name, email, created_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Demo PM', 'pm@nexus.local', datetime('now')),
  ('22222222-2222-2222-2222-222222222222', 'Demo Dev', 'dev@nexus.local', datetime('now'))
ON CONFLICT(id) DO NOTHING;

INSERT INTO projects (id, name, settings_json, created_at, updated_at)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Default Project',
  json('{
    "gatePolicy": {
      "LOCK_REPORT": "SOFT",
      "APPROVE_RELEASE": "SOFT"
    },
    "evidencePolicy": {
      "screenshotEnabled": true,
      "intervalSec": 90,
      "keepKeyframes": 6,
      "allowPause": true
    },
    "processTemplate": {
      "steps": [
        { "key": "IDEA", "requiredArtifacts": [], "suggestedArtifacts": [] },
        { "key": "BA", "requiredArtifacts": ["REQ_SUMMARY"], "suggestedArtifacts": ["USER_STORY", "FLOW"] },
        { "key": "DESIGN", "requiredArtifacts": ["ERD"], "suggestedArtifacts": ["API_SPEC"] },
        { "key": "PLAN", "requiredArtifacts": ["BACKLOG_LINK"], "suggestedArtifacts": [] },
        { "key": "DEV", "requiredArtifacts": ["PR_LINK"], "suggestedArtifacts": [] },
        { "key": "REVIEW", "requiredArtifacts": ["PR_APPROVED"], "suggestedArtifacts": [] },
        { "key": "QA", "requiredArtifacts": ["TEST_REPORT_OR_BUGS"], "suggestedArtifacts": [] },
        { "key": "DEPLOY", "requiredArtifacts": ["RELEASE_NOTE"], "suggestedArtifacts": [] },
        { "key": "IMPROVE", "requiredArtifacts": ["RETRO_NOTE"], "suggestedArtifacts": [] }
      ]
    }
  }'),
  datetime('now'),
  datetime('now')
)
ON CONFLICT(id) DO NOTHING;

INSERT INTO project_members (id, project_id, user_id, capabilities_json, created_at)
VALUES
  ('aaaa1111-aaaa-1111-aaaa-1111aaaa1111', '00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', json('["PM","LEAD"]'), datetime('now')),
  ('bbbb2222-bbbb-2222-bbbb-2222bbbb2222', '00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', json('["DEV"]'), datetime('now'))
ON CONFLICT(id) DO NOTHING;

INSERT INTO work_items (id, project_id, type, title, description, current_step, status, external_link, created_by_user_id, created_at, updated_at)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  '00000000-0000-0000-0000-000000000000',
  'FEATURE',
  'Sample Feature: Improve login UX',
  'Simple sample story to showcase process board and Today view.',
  'DEV',
  'IN_PROGRESS',
  'https://example.com/ticket/123',
  '11111111-1111-1111-1111-111111111111',
  datetime('now'),
  datetime('now')
)
ON CONFLICT(id) DO NOTHING;

INSERT INTO task_instances (id, project_id, work_item_id, owner_user_id, date, title, step_key, estimate_min, state, start_at, end_at, time_spent_sec, done_summary, blockers, created_at, updated_at)
VALUES (
  '44444444-4444-4444-4444-444444444444',
  '00000000-0000-0000-0000-000000000000',
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222',
  strftime('%Y-%m-%d', 'now'),
  'Improve login form validation',
  'DEV',
  120,
  'PLANNED',
  NULL,
  NULL,
  0,
  NULL,
  NULL,
  datetime('now'),
  datetime('now')
)
ON CONFLICT(id) DO NOTHING;
