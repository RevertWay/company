import { Capabilities } from "./core/capabilities.js";
import type { TaskInput } from "./core/task.js";
import type { StageName, StageResult, PipelineRun } from "./core/plan.js";
import type { RunOutcome } from "./core/memory.js";
import type { Provider } from "./core/provider.js";
import { loadConfig, type ConfigPaths, type LoadedConfig } from "./config/loadConfig.js";
import { buildProviderRegistry, ProviderRegistry } from "./providers/ProviderRegistry.js";

import { TaskAnalyzer } from "./modules/TaskAnalyzer.js";
import { RiskAnalyzer } from "./modules/RiskAnalyzer.js";
import { PrivacyManager } from "./modules/PrivacyManager.js";
import { CapabilityRouter } from "./modules/CapabilityRouter.js";
import { CostOptimizer } from "./modules/CostOptimizer.js";
import { ExecutionEngine, confidenceThresholdForStakes } from "./modules/ExecutionEngine.js";
import { PlanningEngine } from "./modules/PlanningEngine.js";
import { ResearchEngine } from "./modules/ResearchEngine.js";
import { EvidenceManager } from "./modules/EvidenceManager.js";
import { VerificationEngine, type VerificationResult } from "./modules/VerificationEngine.js";
import { IndependentCritic, type CritiqueResult } from "./modules/IndependentCritic.js";
import { HumanizationEngine } from "./modules/HumanizationEngine.js";
import { QualityAssuranceLayer } from "./modules/QualityAssuranceLayer.js";
import { PublishingLayer } from "./modules/PublishingLayer.js";
import { ConfidenceScoringEngine } from "./modules/ConfidenceScoringEngine.js";
import { MemoryLayer } from "./modules/MemoryLayer.js";
import { LearningLayer } from "./modules/LearningLayer.js";

export interface OrchestratorOptions {
  configPaths?: ConfigPaths;
  providerOverrides?: Record<string, Provider>;
  memory?: MemoryLayer;
}

/**
 * The composition root. Every module is built once, here, with explicit
 * constructor injection — no decorator-driven DI framework, no service
 * locator. Anything wanting a different provider set, a different memory
 * backend, or a mock for testing passes it in through OrchestratorOptions;
 * nothing below this file needs to change.
 */
export class Orchestrator {
  readonly config: LoadedConfig;
  readonly providerRegistry: ProviderRegistry;

  private readonly taskAnalyzer: TaskAnalyzer;
  private readonly riskAnalyzer: RiskAnalyzer;
  private readonly router: CapabilityRouter;
  private readonly executionEngine: ExecutionEngine;
  private readonly planningEngine: PlanningEngine;
  private readonly researchEngine: ResearchEngine;
  private readonly evidenceManager: EvidenceManager;
  private readonly verificationEngine: VerificationEngine;
  private readonly independentCritic: IndependentCritic;
  private readonly humanizationEngine: HumanizationEngine;
  private readonly qualityAssuranceLayer: QualityAssuranceLayer;
  private readonly publishingLayer: PublishingLayer;
  private readonly confidenceScoringEngine: ConfidenceScoringEngine;
  readonly memory: MemoryLayer;
  readonly learning: LearningLayer;

  constructor(options: OrchestratorOptions = {}) {
    this.config = loadConfig(options.configPaths);
    this.providerRegistry = buildProviderRegistry(this.config.providers, options.providerOverrides ?? {});

    this.taskAnalyzer = new TaskAnalyzer();
    this.riskAnalyzer = new RiskAnalyzer();
    this.router = new CapabilityRouter(this.providerRegistry, this.config.capabilityRegistry, new PrivacyManager());
    this.executionEngine = new ExecutionEngine(this.router, new CostOptimizer());
    this.planningEngine = new PlanningEngine();
    this.researchEngine = new ResearchEngine(this.executionEngine);
    this.evidenceManager = new EvidenceManager();
    this.verificationEngine = new VerificationEngine();
    this.independentCritic = new IndependentCritic(this.executionEngine);
    this.humanizationEngine = new HumanizationEngine(this.executionEngine);
    this.qualityAssuranceLayer = new QualityAssuranceLayer();
    this.publishingLayer = new PublishingLayer();
    this.confidenceScoringEngine = new ConfidenceScoringEngine();
    this.memory = options.memory ?? new MemoryLayer();
    this.learning = new LearningLayer(this.memory);
  }

  async run(input: TaskInput): Promise<PipelineRun> {
    const stageResults: StageResult[] = [];

    const record = <T>(stage: StageName, fn: () => T, extra?: (r: T) => Partial<StageResult>): T => {
      const startedAt = new Date().toISOString();
      const result = fn();
      stageResults.push({ stage, startedAt, finishedAt: new Date().toISOString(), ...(extra ? extra(result) : {}) });
      return result;
    };

    const recordAsync = async <T>(stage: StageName, fn: () => Promise<T>, extra?: (r: T) => Partial<StageResult>): Promise<T> => {
      const startedAt = new Date().toISOString();
      const result = await fn();
      stageResults.push({ stage, startedAt, finishedAt: new Date().toISOString(), ...(extra ? extra(result) : {}) });
      return result;
    };

    // Stages 1-3: analyze, assess risk, plan. These always run and always run in this order —
    // everything after is switched on/off per the plan they produce.
    const analysis = record("task_analysis", () => this.taskAnalyzer.analyze(input));
    const risk = record("risk_assessment", () => this.riskAnalyzer.assess(input, analysis, this.config.policies.privacy));
    const plan = record("planning", () => this.planningEngine.build(analysis, risk));

    const confidenceThreshold = confidenceThresholdForStakes(risk.stakes);
    const primaryCapability = analysis.requiredCapabilities[0] ?? Capabilities.ReasoningBalanced;

    const routingDecision = record(
      "capability_assignment",
      () => this.router.route(primaryCapability, risk.privacyLevel, this.config.policies),
      (decision) => ({ metadata: { candidateCount: decision.candidates.length, excludedCount: decision.excluded.length } })
    );

    let evidenceLedger = this.evidenceManager.getOrCreate(input.id);
    if (plan.stages.includes("research")) {
      const research = await recordAsync(
        "research",
        () => this.researchEngine.gather(input, analysis, risk.privacyLevel, this.config.policies, confidenceThreshold),
        (r) => ({ providerId: r.run.outcome.result.providerId, output: r.run.outcome.result.output })
      );
      evidenceLedger = this.evidenceManager.add(input.id, research.evidence);
    }

    const executionRun = await recordAsync(
      "execution",
      () =>
        this.executionEngine.run({
          capability: primaryCapability,
          task: input,
          instructions: `Perform the "${analysis.category}" task described in the input.`,
          privacyLevel: risk.privacyLevel,
          policy: this.config.policies,
          confidenceThreshold,
          evidence: evidenceLedger.items
        }),
      (r) => ({ providerId: r.outcome.result.providerId, output: r.outcome.result.output, metadata: { escalations: r.outcome.escalations, exhausted: r.outcome.exhausted } })
    );
    let output = executionRun.outcome.result.output;
    const authorVendorFamily = executionRun.outcome.candidateTried.provider.vendorFamily;

    let critique: CritiqueResult | undefined;
    if (plan.stages.includes("independent_critique")) {
      critique = await recordAsync(
        "independent_critique",
        () =>
          this.independentCritic.critique({
            task: input,
            category: analysis.category,
            output,
            authorVendorFamily,
            crossVendorRequired: risk.requiresCrossVendorReview,
            privacyLevel: risk.privacyLevel,
            policy: this.config.policies,
            confidenceThreshold
          }),
        (r) => ({ providerId: r.run.outcome.result.providerId, metadata: { passed: r.passed, crossVendorEnforced: r.crossVendorEnforced } })
      );
    }

    let verification: VerificationResult | undefined;
    if (plan.stages.includes("verification")) {
      verification = record("verification", () =>
        this.verificationEngine.verify(evidenceLedger, this.config.policies.evidence, analysis.containsCheckableClaims)
      );
    }

    if (plan.stages.includes("humanization")) {
      const humanized = await recordAsync(
        "humanization",
        () =>
          this.humanizationEngine.apply({
            task: input,
            output,
            privacyLevel: risk.privacyLevel,
            policy: this.config.policies,
            confidenceThreshold
          }),
        (r) => ({ metadata: { applied: r.applied, reason: r.reason } })
      );
      output = humanized.output;
    }

    const qa = record("quality_audit", () => this.qualityAssuranceLayer.audit({ output, risk, verification, critique }));

    const confidence = record("confidence_scoring", () =>
      this.confidenceScoringEngine.score({
        providerSelfConfidence: executionRun.outcome.result.selfReportedConfidence,
        evidenceConsistency: verification?.evidenceConsistency,
        independentReviewPassed: critique?.passed
      })
    );

    const publishDecision = record("publish", () => this.publishingLayer.decide(confidence, risk, qa.passed));

    const outcome: RunOutcome = executionRun.outcome.exhausted
      ? "escalated_exhausted"
      : publishDecision.requiresHumanAction
        ? "human_required"
        : "success";

    await this.memory.recordCapabilityRun({
      taskId: input.id,
      category: analysis.category,
      capability: primaryCapability,
      candidate: executionRun.outcome.candidateTried,
      escalations: executionRun.outcome.escalations,
      confidenceLevel: confidence.level,
      outcome
    });

    return {
      taskId: input.id,
      plan,
      stageResults,
      finalOutput: output,
      confidence,
      published: publishDecision.published,
      requiresHumanAction: publishDecision.requiresHumanAction,
      humanActionReason: publishDecision.reason
    };
  }
}

export function createOrchestrator(options: OrchestratorOptions = {}): Orchestrator {
  return new Orchestrator(options);
}
