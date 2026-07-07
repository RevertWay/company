export interface HumanizationPolicyConfig {
  enabled: boolean;
  /** The only condition under which humanization may run. */
  allowedWhen: "user_authored_or_substantively_edited";
  /** Contexts where humanization is refused regardless of the flag above. */
  disallowedContexts: string[];
}

export interface EvidencePolicyConfig {
  minSupportStrength: "direct" | "partial";
  requireSourceForEveryClaim: boolean;
}

export interface CitationPolicyConfig {
  style: string;
  /** Task category strings — kept as `string[]` since this is runtime config (zod-validated), not a compile-time union. */
  requireForCategories: string[];
}

export interface InternetPolicyConfig {
  defaultAllowed: boolean;
  requiredForCheckableClaims: boolean;
}

export interface PrivacyPolicyConfig {
  restrictedRequiresLocalOnly: boolean;
  sensitivePatterns: string[];
}

export interface AcademicPolicyConfig {
  requireCitationTrail: boolean;
  requireIndependentAcademicReview: boolean;
}

export interface SecurityPolicyConfig {
  requireIndependentReviewForCode: boolean;
  requireHumanSignOffBeforeShip: boolean;
}

export interface CostPolicyConfig {
  maxEscalations: number;
  startTier: "cheapest" | "secondary" | "primary";
}

/** All eight policies named in the brief, each independently configurable. */
export interface PolicyConfig {
  humanization: HumanizationPolicyConfig;
  evidence: EvidencePolicyConfig;
  citation: CitationPolicyConfig;
  internet: InternetPolicyConfig;
  privacy: PrivacyPolicyConfig;
  academic: AcademicPolicyConfig;
  security: SecurityPolicyConfig;
  cost: CostPolicyConfig;
}
