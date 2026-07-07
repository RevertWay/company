import type { TaskInput, TaskAnalysis, TaskCategory, ReasoningDepth } from "../core/task.js";
import { Capabilities, type Capability } from "../core/capabilities.js";

interface CategoryRule {
  category: TaskCategory;
  patterns: RegExp[];
}

/**
 * Ordered keyword rules. First match wins, so more specific categories are
 * listed before their broader neighbours (e.g. "debugging" before "programming").
 * This is a deliberately simple, fully local, zero-cost first pass — see the
 * class doc below for how to extend it with a real classifier.
 */
const CATEGORY_RULES: CategoryRule[] = [
  { category: "security", patterns: [/\bsecurity\b/i, /\bvulnerabilit/i, /\bpenetration test/i, /\bexploit\b/i, /\bcve\b/i] },
  { category: "debugging", patterns: [/\bdebug/i, /\bbug\b/i, /\bstack trace/i, /\bwhy (is|does) .* (fail|crash|break)/i] },
  { category: "code_review", patterns: [/\bcode review\b/i, /\breview this (code|pr|pull request)\b/i] },
  { category: "architecture", patterns: [/\barchitecture\b/i, /\bsystem design\b/i, /\bdesign (a|the) (system|schema|api)\b/i] },
  { category: "programming", patterns: [/\bimplement\b/i, /\bwrite (a|the) (function|class|script|program|code)\b/i, /\brefactor\b/i, /\bcode\b/i] },

  { category: "primary_sources", patterns: [/\bprimary source/i, /\barchival\b/i, /\boriginal document/i, /\bmanuscript\b/i] },
  { category: "academic_literature", patterns: [/\bliterature review\b/i, /\bpeer.?reviewed\b/i, /\bcite\b/i, /\bcitation/i, /\bjournal article/i] },
  { category: "fact_checking", patterns: [/\bfact.?check/i, /\bis it true\b/i, /\bverify (this|that|whether)\b/i] },
  { category: "research", patterns: [/\bresearch\b/i, /\binvestigate\b/i, /\blook into\b/i, /\bfind (out|sources|information)\b/i] },

  { category: "legal_drafting", patterns: [/\bcontract\b/i, /\bnda\b/i, /\bterms of service\b/i, /\blegal (clause|draft|agreement)\b/i] },
  { category: "finance", patterns: [/\bbudget\b/i, /\bforecast\b/i, /\binvoice\b/i, /\btax(es)?\b/i, /\bfinancial model/i] },
  { category: "business_planning", patterns: [/\bbusiness plan\b/i, /\bstrategy\b/i, /\bgo.?to.?market\b/i, /\bmarket entry\b/i] },
  { category: "data_analysis", patterns: [/\banalyse (this|the) data\b/i, /\banalyze (this|the) data\b/i, /\bspreadsheet\b/i, /\bdataset\b/i, /\bstatistics\b/i] },
  { category: "automation", patterns: [/\bautomate\b/i, /\bautomation\b/i, /\bcron\b/i, /\bworkflow\b/i, /\bschedule this to run\b/i] },
  { category: "project_management", patterns: [/\bproject plan\b/i, /\bmilestone/i, /\bsprint\b/i, /\btimeline\b/i] },

  { category: "risk_assessment", patterns: [/\brisk assessment\b/i, /\bwhat could go wrong\b/i, /\bworst case\b/i] },
  { category: "devils_advocate", patterns: [/\bdevil'?s advocate\b/i, /\bpoke holes\b/i, /\bargue against\b/i, /\bsteelman\b/i] },
  { category: "critical_review", patterns: [/\bcritique\b/i, /\bcritical review\b/i, /\bpeer review this\b/i] },
  { category: "quality_assurance", patterns: [/\bqa\b/i, /\bquality assurance\b/i, /\btest plan\b/i, /\bcheck for errors\b/i] },

  { category: "humanization", patterns: [/\bhumani[sz]e\b/i, /\bsound less (ai|robotic)\b/i, /\bmake this sound (human|natural)\b/i] },
  { category: "translation", patterns: [/\btranslate\b/i, /\btranslation\b/i] },
  { category: "editing", patterns: [/\bedit\b/i, /\bproofread\b/i, /\bcopy.?edit\b/i, /\btighten this\b/i] },
  { category: "writing", patterns: [/\bwrite\b/i, /\bdraft\b/i, /\bessay\b/i, /\bstory\b/i, /\bnarrative\b/i] },

  { category: "seo", patterns: [/\bseo\b/i, /\bkeyword/i, /\bsearch ranking\b/i] },
  { category: "social_media", patterns: [/\btweet\b/i, /\bpost on (x|twitter|instagram|tiktok|linkedin)\b/i, /\bsocial media\b/i] },
  { category: "marketing", patterns: [/\bmarketing\b/i, /\bad campaign\b/i, /\bcopywriting\b/i] },
  { category: "publishing", patterns: [/\bpublish\b/i, /\bgo live\b/i, /\bship this (post|page|article)\b/i] },

  { category: "video", patterns: [/\bvideo\b/i, /\bfootage\b/i, /\banimation\b/i] },
  { category: "image", patterns: [/\bimage\b/i, /\billustration\b/i, /\bpicture of\b/i, /\blogo\b/i, /\bgenerate .* (photo|art)\b/i] },
  { category: "audio", patterns: [/\baudio\b/i, /\bvoice.?over\b/i, /\bpodcast\b/i, /\btext.?to.?speech\b/i] },

  { category: "email", patterns: [/\bemail\b/i, /\breply to\b/i, /\binbox\b/i] },
  { category: "scheduling", patterns: [/\bschedule\b/i, /\bcalendar\b/i, /\bbook a meeting\b/i, /\bavailability\b/i] },
  { category: "customer_support", patterns: [/\bcustomer (support|complaint|ticket)\b/i, /\brefund\b/i] },
  { category: "knowledge_management", patterns: [/\bnotes?\b/i, /\bknowledge base\b/i, /\borganise (my|these) (files|documents)\b/i, /\borganize (my|these) (files|documents)\b/i] },

  { category: "long_context_analysis", patterns: [/\bsummari[sz]e (this|the) (document|report|book|transcript)\b/i, /\banalyse the (whole|entire) (document|corpus)\b/i, /\banalyze the (whole|entire) (document|corpus)\b/i] }
];

const CATEGORY_CAPABILITIES: Record<TaskCategory, Capability[]> = {
  research: [Capabilities.ResearchWeb, Capabilities.ReasoningBalanced],
  academic_literature: [Capabilities.ResearchAcademic, Capabilities.AcademicReview],
  primary_sources: [Capabilities.ReasoningDeep, Capabilities.HistoricalReview],
  fact_checking: [Capabilities.FactCheck, Capabilities.ResearchWeb],
  programming: [Capabilities.CodeWrite],
  debugging: [Capabilities.CodeDebug],
  architecture: [Capabilities.Architecture, Capabilities.ReasoningDeep],
  code_review: [Capabilities.CodeReview],
  security: [Capabilities.SecurityReview, Capabilities.ReasoningDeep],
  writing: [Capabilities.WritingGeneral],
  editing: [Capabilities.CopyEdit],
  humanization: [Capabilities.Humanize],
  translation: [Capabilities.Translation],
  seo: [Capabilities.WritingGeneral, Capabilities.ResearchWeb],
  marketing: [Capabilities.WritingGeneral],
  social_media: [Capabilities.WritingGeneral, Capabilities.ResearchWeb],
  publishing: [Capabilities.Publish],
  video: [Capabilities.VideoGenerate],
  image: [Capabilities.ImageGenerate],
  audio: [Capabilities.AudioGenerate],
  business_planning: [Capabilities.ReasoningDeep, Capabilities.Planning],
  finance: [Capabilities.ReasoningBalanced, Capabilities.DataAnalysis],
  data_analysis: [Capabilities.DataAnalysis],
  automation: [Capabilities.ReasoningBalanced, Capabilities.CodeWrite],
  legal_drafting: [Capabilities.ReasoningDeep, Capabilities.LegalReview],
  project_management: [Capabilities.ProjectManagement],
  email: [Capabilities.ReasoningFast, Capabilities.WritingGeneral],
  knowledge_management: [Capabilities.ReasoningFast],
  scheduling: [Capabilities.ReasoningFast],
  customer_support: [Capabilities.ReasoningBalanced],
  critical_review: [Capabilities.IndependentReview, Capabilities.ReasoningDeep],
  devils_advocate: [Capabilities.IndependentReview],
  risk_assessment: [Capabilities.RiskReview, Capabilities.ReasoningDeep],
  quality_assurance: [Capabilities.ReasoningBalanced],
  long_context_analysis: [Capabilities.ReasoningBalanced],
  general: [Capabilities.ReasoningBalanced]
};

const DEEP_REASONING_CATEGORIES = new Set<TaskCategory>([
  "architecture",
  "security",
  "legal_drafting",
  "risk_assessment",
  "business_planning",
  "primary_sources",
  "critical_review"
]);

const SHALLOW_REASONING_CATEGORIES = new Set<TaskCategory>([
  "scheduling",
  "email",
  "knowledge_management"
]);

const CITATION_CATEGORIES = new Set<TaskCategory>([
  "research",
  "academic_literature",
  "primary_sources",
  "fact_checking"
]);

const MULTI_OPINION_CATEGORIES = new Set<TaskCategory>([
  "security",
  "legal_drafting",
  "critical_review",
  "devils_advocate",
  "risk_assessment",
  "architecture",
  "academic_literature"
]);

const CODING_CATEGORIES = new Set<TaskCategory>(["programming", "debugging", "code_review", "architecture", "security", "automation"]);
const HUMAN_REVIEW_HINT_CATEGORIES = new Set<TaskCategory>(["legal_drafting", "security", "publishing", "primary_sources", "finance", "business_planning"]);

const CHECKABLE_CLAIM_PATTERN = /\b(19|20)\d{2}\b|\b\d+(\.\d+)?%|according to|study shows|research shows|statistics show|the data shows/i;
const RECENCY_PATTERN = /\blatest\b|\bcurrent(ly)?\b|\btoday\b|\bthis (week|month|year)\b|\brecent(ly)?\b|\bup.?to.?date\b/i;
const DESIGN_PATTERN = /\bdesign\b|\blayout\b|\bmockup\b|\bwireframe\b|\blogo\b|\bbrand identity\b/i;

/**
 * Infers everything the rest of the pipeline needs from raw task text — no
 * user prompts, no clarifying questions. This reference implementation is a
 * deterministic, local, zero-cost keyword classifier on purpose: it is
 * exactly the kind of cheap-tier work that should never spend a premium
 * model call (see CapabilityRouter/CostOptimizer). For inputs these
 * heuristics can't confidently place, wire a `classification` capability
 * provider in front of this class rather than growing the regex list forever.
 */
export class TaskAnalyzer {
  analyze(input: TaskInput): TaskAnalysis {
    const text = input.text;
    const signals: string[] = [];

    const category = this.detectCategory(text, signals);
    const reasoningDepth = this.detectReasoningDepth(category, text, signals);
    const requiredCapabilities = CATEGORY_CAPABILITIES[category];

    const containsCheckableClaims = CHECKABLE_CLAIM_PATTERN.test(text) || CITATION_CATEGORIES.has(category);
    if (containsCheckableClaims) signals.push("text contains checkable claims (dates/stats/attributions)");

    const needsInternet =
      CITATION_CATEGORIES.has(category) || category === "seo" || category === "social_media" || containsCheckableClaims || RECENCY_PATTERN.test(text);
    if (needsInternet) signals.push("live grounding required (recency or verifiability)");

    const needsCitations = CITATION_CATEGORIES.has(category);
    const needsMultipleOpinions = MULTI_OPINION_CATEGORIES.has(category);
    const needsCoding = CODING_CATEGORIES.has(category);
    const needsImageGeneration = category === "image" || /\bgenerate (an|a) (image|picture|illustration)\b/i.test(text);
    const needsDesign = DESIGN_PATTERN.test(text) || category === "image";
    const needsHumanReviewHint = HUMAN_REVIEW_HINT_CATEGORIES.has(category);

    const estimatedContextTokens = this.estimateContextTokens(input);

    return {
      taskId: input.id,
      category,
      reasoningDepth,
      requiredCapabilities,
      needsInternet,
      needsCitations,
      needsMultipleOpinions,
      needsCoding,
      needsImageGeneration,
      needsDesign,
      needsHumanReviewHint,
      estimatedContextTokens,
      containsCheckableClaims,
      signals
    };
  }

  private detectCategory(text: string, signals: string[]): TaskCategory {
    for (const rule of CATEGORY_RULES) {
      if (rule.patterns.some((pattern) => pattern.test(text))) {
        signals.push(`category matched by pattern for "${rule.category}"`);
        return rule.category;
      }
    }
    signals.push("no category pattern matched — defaulted to general");
    return "general";
  }

  private detectReasoningDepth(category: TaskCategory, text: string, signals: string[]): ReasoningDepth {
    if (DEEP_REASONING_CATEGORIES.has(category)) {
      signals.push(`"${category}" always warrants deep reasoning`);
      return "deep";
    }
    if (SHALLOW_REASONING_CATEGORIES.has(category) && text.length < 200) {
      signals.push(`"${category}" with short input — shallow reasoning is sufficient`);
      return "shallow";
    }
    return "standard";
  }

  private estimateContextTokens(input: TaskInput): number {
    const textTokens = Math.ceil(input.text.length / 4);
    const attachmentTokens = (input.attachments?.length ?? 0) * 500;
    return textTokens + attachmentTokens;
  }
}
