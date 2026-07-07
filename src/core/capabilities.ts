/**
 * Capability identifiers are open strings, not an exhaustive enum: adding a new
 * capability (and therefore a new provider role) must never require touching
 * this file's consumers, only the capability registry config. The constants
 * below exist purely so internal modules can reference well-known IDs without
 * typos — they are not an exhaustive list and nothing in the system rejects
 * an unlisted capability string.
 */
export type Capability = string;

export const Capabilities = {
  ReasoningDeep: "reasoning.deep",
  ReasoningBalanced: "reasoning.balanced",
  ReasoningFast: "reasoning.fast",

  ResearchWeb: "research.web",
  ResearchAcademic: "research.academic",
  FactCheck: "fact.check",

  CodeWrite: "code.write",
  CodeDebug: "code.debug",
  CodeReview: "code.review",
  Architecture: "architecture",
  SecurityReview: "review.security",

  WritingNarrative: "writing.narrative",
  WritingGeneral: "writing.general",
  CopyEdit: "editing.copy",
  Translation: "translation",
  Humanize: "humanize",

  ImageGenerate: "image.generate",
  VideoGenerate: "video.generate",
  AudioGenerate: "audio.generate",
  Design: "design",

  IndependentReview: "review.independent",
  LegalReview: "review.legal",
  MedicalReview: "review.medical",
  ReligiousReview: "review.religious",
  HistoricalReview: "review.historical",
  AcademicReview: "review.academic",
  RiskReview: "review.risk",

  PrivacySafeDraft: "privacy.safe_draft",
  Publish: "publish",

  DataAnalysis: "data.analysis",
  Planning: "planning",
  ProjectManagement: "project.management",

  Classification: "classification"
} as const;

export type WellKnownCapability = (typeof Capabilities)[keyof typeof Capabilities];
