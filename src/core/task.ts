import type { Capability } from "./capabilities.js";

export interface Attachment {
  kind: "image" | "audio" | "video" | "document";
  ref: string;
}

/** The raw unit of work entering the system. Nothing vendor-specific belongs here. */
export interface TaskInput {
  id: string;
  text: string;
  attachments?: Attachment[];
  context?: Record<string, unknown>;
}

export type TaskCategory =
  | "research"
  | "academic_literature"
  | "primary_sources"
  | "fact_checking"
  | "programming"
  | "debugging"
  | "architecture"
  | "code_review"
  | "security"
  | "writing"
  | "editing"
  | "humanization"
  | "translation"
  | "seo"
  | "marketing"
  | "social_media"
  | "publishing"
  | "video"
  | "image"
  | "audio"
  | "business_planning"
  | "finance"
  | "data_analysis"
  | "automation"
  | "legal_drafting"
  | "project_management"
  | "email"
  | "knowledge_management"
  | "scheduling"
  | "customer_support"
  | "critical_review"
  | "devils_advocate"
  | "risk_assessment"
  | "quality_assurance"
  | "long_context_analysis"
  | "general";

export type ReasoningDepth = "shallow" | "standard" | "deep";

/**
 * Output of the Task Analyzer. Every field here is inferred — the system never
 * asks the user to classify their own request.
 */
export interface TaskAnalysis {
  taskId: string;
  category: TaskCategory;
  reasoningDepth: ReasoningDepth;
  requiredCapabilities: Capability[];
  needsInternet: boolean;
  needsCitations: boolean;
  needsMultipleOpinions: boolean;
  needsCoding: boolean;
  needsImageGeneration: boolean;
  needsDesign: boolean;
  needsHumanReviewHint: boolean;
  estimatedContextTokens: number;
  containsCheckableClaims: boolean;
  /** Human-readable reasons the analyzer produced this result, for audit logs. */
  signals: string[];
}
