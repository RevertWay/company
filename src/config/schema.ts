import { z } from "zod";

/** Validates config/capability-registry.json. */
export const capabilityRoleEntrySchema = z.object({
  capability: z.string().min(1),
  primary: z.array(z.string()),
  secondary: z.array(z.string()),
  cheapest: z.array(z.string())
});

export const capabilityRegistrySchema = z.object({
  roles: z.array(capabilityRoleEntrySchema)
});

/** Validates config/providers.json — the only file where vendor identity appears, as data. */
export const providerCostProfileSchema = z.object({
  relativeCost: z.number().min(0),
  relativeLatency: z.number().min(0)
});

export const providerAdapterConfigSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("mock") }),
  z.object({
    type: z.literal("http"),
    url: z.string().url(),
    apiKeyEnvVar: z.string().optional()
  })
]);

export const providerConfigSchema = z.object({
  id: z.string().min(1),
  vendorFamily: z.string().min(1),
  capabilities: z.array(z.string()).min(1),
  costProfile: providerCostProfileSchema,
  privacySafe: z.boolean().default(false),
  adapter: providerAdapterConfigSchema
});

export const providersConfigSchema = z.array(providerConfigSchema);

/** Validates config/policies.json. */
export const policyConfigSchema = z.object({
  humanization: z.object({
    enabled: z.boolean(),
    allowedWhen: z.literal("user_authored_or_substantively_edited"),
    disallowedContexts: z.array(z.string())
  }),
  evidence: z.object({
    minSupportStrength: z.enum(["direct", "partial"]),
    requireSourceForEveryClaim: z.boolean()
  }),
  citation: z.object({
    style: z.string(),
    requireForCategories: z.array(z.string())
  }),
  internet: z.object({
    defaultAllowed: z.boolean(),
    requiredForCheckableClaims: z.boolean()
  }),
  privacy: z.object({
    restrictedRequiresLocalOnly: z.boolean(),
    sensitivePatterns: z.array(z.string())
  }),
  academic: z.object({
    requireCitationTrail: z.boolean(),
    requireIndependentAcademicReview: z.boolean()
  }),
  security: z.object({
    requireIndependentReviewForCode: z.boolean(),
    requireHumanSignOffBeforeShip: z.boolean()
  }),
  cost: z.object({
    maxEscalations: z.number().int().min(0),
    startTier: z.enum(["cheapest", "secondary", "primary"])
  })
});

export type ProviderConfig = z.infer<typeof providerConfigSchema>;
