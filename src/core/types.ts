export type UUID = string;

export type ProjectSettings = {
  gatePolicy: Record<GatePoint, GateMode>;
  evidencePolicy: EvidencePolicy;
  processTemplate: ProcessTemplate;
};

export type Project = {
  id: UUID;
  name: string;
  settingsJson: ProjectSettings;
  createdAt: string;
  updatedAt: string;
};

export type ProjectMember = {
  id: UUID;
  projectId: UUID;
  userId: UUID;
  capabilitiesJson: string[];
  createdAt: string;
};

export type User = {
  id: UUID;
  displayName: string;
  email?: string;
  createdAt: string;
};

export type WorkItemType = "FEATURE" | "BUG" | "TECH" | "SPIKE" | "DOC";
export type StepKey =
  | "IDEA"
  | "BA"
  | "DESIGN"
  | "PLAN"
  | "DEV"
  | "REVIEW"
  | "QA"
  | "DEPLOY"
  | "IMPROVE";
export type WorkStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "BLOCKED"
  | "DONE"
  | "CANCELLED";

export type WorkItem = {
  id: UUID;
  projectId: UUID;
  type: WorkItemType;
  title: string;
  description?: string;
  currentStep: StepKey;
  status: WorkStatus;
  externalLink?: string;
  createdByUserId: UUID;
  createdAt: string;
  updatedAt: string;
};

export type ArtifactType =
  | "REQ_SUMMARY"
  | "USER_STORY"
  | "FLOW"
  | "ERD"
  | "API_SPEC"
  | "BACKLOG_LINK"
  | "PR_LINK"
  | "PR_APPROVED"
  | "TEST_REPORT_OR_BUGS"
  | "RELEASE_NOTE"
  | "RETRO_NOTE";

export type ArtifactValueType = "LINK" | "FILE" | "TEXT";

export type Artifact = {
  id: UUID;
  projectId: UUID;
  workItemId: UUID;
  stepKey: StepKey;
  type: ArtifactType;
  valueType: ArtifactValueType;
  value: string;
  createdByUserId: UUID;
  createdAt: string;
};

export type TaskState = "PLANNED" | "STARTED" | "DONE" | "LOCKED";

export type TaskInstance = {
  id: UUID;
  projectId: UUID;
  workItemId: UUID;
  ownerUserId: UUID;
  date: string;
  title: string;
  stepKey: StepKey;
  estimateMin?: number | null;
  state: TaskState;
  startAt?: string | null;
  endAt?: string | null;
  timeSpentSec?: number;
  doneSummary?: string | null;
  blockers?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EvidenceType = "SCREENSHOT" | "FILE" | "LINK" | "NOTE";

export type Evidence = {
  id: UUID;
  projectId: UUID;
  taskInstanceId: UUID;
  type: EvidenceType;
  uri: string;
  metaJson: Record<string, unknown>;
  isKeyframe: boolean;
  createdAt: string;
};

export type ComplianceStatus = "PASS" | "WARN" | "FAIL";

export type ComplianceRecord = {
  id: UUID;
  projectId: UUID;
  workItemId: UUID;
  stepKey: StepKey;
  status: ComplianceStatus;
  missingArtifactsJson: ArtifactType[];
  notes?: string | null;
  updatedAt: string;
};

export type ProcessTemplateStep = {
  key: StepKey;
  requiredArtifacts: ArtifactType[];
  suggestedArtifacts?: ArtifactType[];
};

export type ProcessTemplate = {
  steps: ProcessTemplateStep[];
};

export type GatePoint = "LOCK_REPORT" | "APPROVE_RELEASE";
export type GateMode = "OFF" | "SOFT" | "HARD";

export type EvidencePolicy = {
  screenshotEnabled: boolean;
  intervalSec: number;
  keepKeyframes: number;
  allowPause: boolean;
};

export type DailyReport = {
  date: string;
  totalTimeSpentSec: number;
  tasks: Array<{
    task: TaskInstance;
    workItem: WorkItem | undefined;
    evidence: Evidence[];
  }>;
};
