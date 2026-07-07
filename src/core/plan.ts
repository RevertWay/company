import type { ConfidenceScore } from "./confidence.js";

export type StageName =
  | "task_analysis"
  | "risk_assessment"
  | "planning"
  | "capability_assignment"
  | "research"
  | "execution"
  | "independent_critique"
  | "verification"
  | "humanization"
  | "quality_audit"
  | "confidence_scoring"
  | "publish";

export interface ExecutionPlan {
  taskId: string;
  stages: StageName[];
  rationale: string[];
}

export interface StageResult {
  stage: StageName;
  providerId?: string;
  output?: string;
  startedAt: string;
  finishedAt: string;
  metadata?: Record<string, unknown>;
}

export interface PipelineRun {
  taskId: string;
  plan: ExecutionPlan;
  stageResults: StageResult[];
  finalOutput?: string;
  confidence?: ConfidenceScore;
  published: boolean;
  requiresHumanAction: boolean;
  humanActionReason?: string;
}
