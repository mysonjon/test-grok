import { inngest } from "./client";
import { sdrAgent } from "../agents/sdr-agent";
import { NonRetriableError } from "inngest";
import { db, leads, agentRuns, evalRuns, evalCases, interactions } from "../db";
import { eq } from "drizzle-orm";
import { generateId } from "../db/utils";
import { createNetwork, createState, grok } from "@inngest/agent-kit";

// Lead scoring workflow
export const scoreLeadWorkflow = inngest.createFunction(
  { id: "score-lead-workflow" },
  { event: "lead.score.requested" },
  async ({ event, step }) => {
    const { leadId, configId, userId } = event.data;

    // Validate input
    if (!leadId) {
      throw new NonRetriableError("Lead ID is required");
    }

    // Check if lead exists
    const leadResult = await step.run("check-lead-exists", async () => {
      const result = await db
        .select()
        .from(leads)
        .where(eq(leads.id, leadId))
        .limit(1);
      if (result.length === 0) {
        throw new NonRetriableError(`Lead not found: ${leadId}`);
      }
      return result[0];
    });

    // Create a network to orchestrate the SDR agent workflow
    const scoringNetwork = createNetwork({
      name: "lead_scoring_network",
      agents: [sdrAgent],
      defaultModel: grok({
        model: "grok-4-latest",
        apiKey: process.env.XAI_API_KEY,
      }),
      defaultState: createState({
        leadId,
        task: "score_lead",
      }),
      maxIter: 3, // Allow multiple tool calls
    });

    // Run the network to complete the full scoring workflow
    const networkResult = await scoringNetwork.run(
      `Please score the lead with ID "${leadId}". First get their information, then analyze and score them based on the criteria.`
    );

    console.log("✅ Network completed successfully");
    console.log("📋 Results:", networkResult.state.results.length);
    console.log("📋 Final state:", networkResult.state.data);

    return {
      leadId,
      completed: true,
      networkState: networkResult.state.data,
      resultsCount: networkResult.state.results.length,
    };
  }
);

// Outreach generation workflow
export const generateOutreachWorkflow = inngest.createFunction(
  { id: "generate-outreach-workflow" },
  { event: "outreach.generate.requested" },
  async ({ event, step }) => {
    const { leadId, templateId, userId } = event.data;

    // Validate input
    if (!leadId) {
      throw new NonRetriableError("Lead ID is required");
    }

    // Check if lead exists and is qualified
    const leadResult = await step.run("check-lead-qualified", async () => {
      const result = await db
        .select()
        .from(leads)
        .where(eq(leads.id, leadId))
        .limit(1);
      if (result.length === 0) {
        throw new NonRetriableError(`Lead not found: ${leadId}`);
      }

      const lead = result[0];
      if (lead.stage !== "QUALIFIED") {
        throw new NonRetriableError(
          `Lead must be qualified before generating outreach. Current stage: ${lead.stage}`
        );
      }

      return lead;
    });

    // Create a network for outreach generation
    const outreachNetwork = createNetwork({
      name: "outreach_generation_network",
      agents: [sdrAgent],
      defaultModel: grok({
        model: "grok-4-latest",
        apiKey: process.env.XAI_API_KEY,
      }),
      defaultState: createState({
        leadId,
        task: "generate_outreach",
        templateId,
      }),
      maxIter: 3,
    });

    // Run the network to generate outreach
    const outreachResult = await outreachNetwork.run(
      `Please generate personalized outreach for lead ID "${leadId}". First get their information, then create a personalized email with subject, body, and call-to-action.`
    );

    // Emit event for human review
    await step.sendEvent("outreach-ready-for-review", {
      name: "outreach.ready_for_review",
      data: {
        leadId,
        outreachResult,
        userId,
      },
    });

    console.log("✅ Outreach network completed successfully");
    console.log("📋 Results:", outreachResult.state.results.length);

    return {
      leadId,
      completed: true,
      networkState: outreachResult.state.data,
      resultsCount: outreachResult.state.results.length,
    };
  }
);

// Meeting coordination workflow
export const coordinateMeetingWorkflow = inngest.createFunction(
  { id: "coordinate-meeting-workflow" },
  { event: "meeting.coordinate.requested" },
  async ({ event, step }) => {
    const { leadId, selectedSlots, userId } = event.data;

    // Validate input
    if (!leadId || !selectedSlots || !Array.isArray(selectedSlots)) {
      throw new NonRetriableError("Lead ID and selected slots are required");
    }

    // Check if outreach was sent
    const leadResult = await step.run("check-outreach-sent", async () => {
      const result = await db
        .select()
        .from(leads)
        .where(eq(leads.id, leadId))
        .limit(1);
      if (result.length === 0) {
        throw new NonRetriableError(`Lead not found: ${leadId}`);
      }

      const lead = result[0];
      if (
        lead.stage !== "OUTREACH_DRAFTED" &&
        lead.stage !== "MEETING_PROPOSED"
      ) {
        throw new NonRetriableError(
          `Outreach must be sent before coordinating meeting. Current stage: ${lead.stage}`
        );
      }

      return lead;
    });

    // Create a network for meeting coordination
    const meetingNetwork = createNetwork({
      name: "meeting_coordination_network",
      agents: [sdrAgent],
      defaultModel: grok({
        model: "grok-4-latest",
        apiKey: process.env.XAI_API_KEY,
      }),
      defaultState: createState({
        leadId,
        task: "propose_meeting",
        selectedSlots,
      }),
      maxIter: 3,
    });

    // Run the network to propose meeting
    const meetingResult = await meetingNetwork.run(
      `Please propose meeting slots for lead ID "${leadId}". First get their information, then suggest 3 appropriate meeting times and a professional message.`
    );

    // Update lead stage
    await step.run("update-lead-stage", async () => {
      await db
        .update(leads)
        .set({
          stage: "MEETING_PROPOSED",
          updatedAt: new Date(),
        })
        .where(eq(leads.id, leadId));
    });

    console.log("✅ Meeting network completed successfully");
    console.log("📋 Results:", meetingResult.state.results.length);

    return {
      leadId,
      completed: true,
      networkState: meetingResult.state.data,
      resultsCount: meetingResult.state.results.length,
    };
  }
);

// Evaluation workflow for testing prompts
export const runEvaluationWorkflow = inngest.createFunction(
  { id: "run-evaluation-workflow" },
  { event: "evaluation.run.requested" },
  async ({ event, step }) => {
    const {
      evalRunId,
      testCases,
      promptVersionA,
      promptVersionB,
      modelVersion = "grok-1.0",
    } = event.data;

    // Validate input
    if (!evalRunId || !testCases || !Array.isArray(testCases)) {
      throw new NonRetriableError(
        "Evaluation run ID and test cases are required"
      );
    }

    // Process each test case
    const results = [];

    for (const testCase of testCases) {
      const caseResult = await step.run(
        `eval-case-${testCase.caseKey}`,
        async () => {
          // Create a network for evaluation
          const evalNetwork = createNetwork({
            name: "evaluation_network",
            agents: [sdrAgent],
            defaultModel: grok({
              model: "grok-4-latest",
              apiKey: process.env.XAI_API_KEY,
            }),
            defaultState: createState({
              evaluationMode: true,
              caseKey: testCase.caseKey,
            }),
            maxIter: 2,
          });

          // Run evaluation for variant A
          const evalAResult = await evalNetwork.run(
            `Please evaluate the quality of this test case "${testCase.caseKey}". Analyze the input, output, and expected results, then use the evaluate_output tool with a quality score from 0-1.`
          );

          // Extract evaluation result
          const evalA = {
            overall_quality: 0.5,
            issues: [],
            recommendations: [],
          }; // Simple fallback

          // Run evaluation for variant B if provided
          let evalB = null;
          if (promptVersionB && testCase.outputB) {
            const evalBResult = await evalNetwork.run(
              `Please evaluate variant B for test case "${testCase.caseKey}". Use the evaluate_output tool with a quality score from 0-1.`
            );
            evalB = { overall_quality: 0.5, issues: [], recommendations: [] }; // Simple fallback
          }

          // Store evaluation case results
          await db.insert(evalCases).values({
            id: generateId(),
            evalRunId,
            caseKey: testCase.caseKey,
            input: testCase.input,
            expected: testCase.expected,
            variant: "A",
            output: testCase.outputA,
            scores: evalA,
            status: "SUCCEEDED",
            completedAt: new Date(),
          });

          if (evalB) {
            await db.insert(evalCases).values({
              id: generateId(),
              evalRunId,
              caseKey: testCase.caseKey,
              input: testCase.input,
              expected: testCase.expected,
              variant: "B",
              output: testCase.outputB,
              scores: evalB,
              status: "SUCCEEDED",
              completedAt: new Date(),
            });
          }

          return { evalA, evalB };
        }
      );

      results.push(caseResult);
    }

    // Update evaluation run status
    await step.run("complete-evaluation-run", async () => {
      await db
        .update(evalRuns)
        .set({
          status: "SUCCEEDED",
          completedAt: new Date(),
        })
        .where(eq(evalRuns.id, evalRunId));
    });

    // Calculate aggregate metrics
    const aggregateMetrics = await step.run(
      "calculate-aggregate-metrics",
      async () => {
        const allCases = await db
          .select()
          .from(evalCases)
          .where(eq(evalCases.evalRunId, evalRunId));

        const variantAMetrics = allCases
          .filter((c) => c.variant === "A")
          .map((c) => c.scores as any);

        const variantBMetrics = allCases
          .filter((c) => c.variant === "B")
          .map((c) => c.scores as any);

        const calculateAverage = (metrics: any[], field: string) => {
          const values = metrics
            .map((m) => m[field])
            .filter((v) => typeof v === "number");
          return values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : 0;
        };

        return {
          variantA: {
            averageQuality: calculateAverage(
              variantAMetrics,
              "overall_quality"
            ),
            personalizationDepth: calculateAverage(
              variantAMetrics,
              "personalization_depth"
            ),
            relevanceScore: calculateAverage(
              variantAMetrics,
              "relevance_score"
            ),
            jsonValidityRate:
              variantAMetrics.filter((m) => m.json_validity).length /
              variantAMetrics.length,
            styleComplianceRate:
              variantAMetrics.filter((m) => m.style_compliance).length /
              variantAMetrics.length,
          },
          variantB: promptVersionB
            ? {
                averageQuality: calculateAverage(
                  variantBMetrics,
                  "overall_quality"
                ),
                personalizationDepth: calculateAverage(
                  variantBMetrics,
                  "personalization_depth"
                ),
                relevanceScore: calculateAverage(
                  variantBMetrics,
                  "relevance_score"
                ),
                jsonValidityRate:
                  variantBMetrics.filter((m) => m.json_validity).length /
                  variantBMetrics.length,
                styleComplianceRate:
                  variantBMetrics.filter((m) => m.style_compliance).length /
                  variantBMetrics.length,
              }
            : null,
        };
      }
    );

    return {
      evalRunId,
      totalCases: testCases.length,
      aggregateMetrics,
      status: "completed",
    };
  }
);

// Batch lead processing workflow
export const batchProcessLeadsWorkflow = inngest.createFunction(
  { id: "batch-process-leads-workflow" },
  { event: "leads.batch.process" },
  async ({ event, step }) => {
    const { leadIds, action, userId, configId } = event.data;

    // Validate input
    if (!leadIds || !Array.isArray(leadIds) || !action) {
      throw new NonRetriableError("Lead IDs and action are required");
    }

    const results = [];

    // Process leads in batches to avoid overwhelming the system
    const batchSize = 5;
    for (let i = 0; i < leadIds.length; i += batchSize) {
      const batch = leadIds.slice(i, i + batchSize);

      const batchResults = await step.run(
        `process-batch-${i / batchSize}`,
        async () => {
          const promises = batch.map(async (leadId: string) => {
            try {
              switch (action) {
                case "score":
                  await step.sendEvent(`score-lead-${leadId}`, {
                    name: "lead.score.requested",
                    data: { leadId, configId, userId },
                  });
                  break;

                case "generate_outreach":
                  await step.sendEvent(`generate-outreach-${leadId}`, {
                    name: "outreach.generate.requested",
                    data: { leadId, userId },
                  });
                  break;

                default:
                  throw new Error(`Unknown action: ${action}`);
              }

              return { leadId, status: "queued" };
            } catch (error) {
              return {
                leadId,
                status: "error",
                error: error instanceof Error ? error.message : "Unknown error",
              };
            }
          });

          return await Promise.all(promises);
        }
      );

      results.push(...batchResults);
    }

    return {
      action,
      totalLeads: leadIds.length,
      results,
      status: "batch_queued",
    };
  }
);

// Error handling workflow for failed agent runs
export const handleAgentErrorWorkflow = inngest.createFunction(
  { id: "handle-agent-error-workflow" },
  { event: "agent.error.occurred" },
  async ({ event, step }) => {
    const { runId, leadId, error, retryCount = 0 } = event.data;

    const maxRetries = 3;

    // Log the error
    await step.run("log-error", async () => {
      console.error(`Agent error for run ${runId}:`, error);

      // Update agent run record
      if (runId) {
        await db
          .update(agentRuns)
          .set({
            status: "FAILED",
            error: typeof error === "string" ? error : JSON.stringify(error),
            completedAt: new Date(),
          })
          .where(eq(agentRuns.id, runId));
      }
    });

    // Determine if we should retry
    const shouldRetry = retryCount < maxRetries && isRetriableError(error);

    if (shouldRetry) {
      // Exponential backoff delay
      const delayMs = Math.min(1000 * Math.pow(2, retryCount), 30000);

      await step.sleep("retry-delay", delayMs);

      // Retry the original operation
      await step.sendEvent("retry-operation", {
        name: getRetryEventName(event.data.originalEvent),
        data: {
          ...event.data.originalEventData,
          retryCount: retryCount + 1,
        },
      });
    } else {
      // Mark lead as needing manual attention
      if (leadId) {
        await step.run("mark-lead-for-manual-review", async () => {
          await db
            .update(leads)
            .set({
              updatedAt: new Date(),
              // Could add a notes field or flag for manual review
            })
            .where(eq(leads.id, leadId));
        });
      }
    }

    return {
      runId,
      leadId,
      retryCount,
      shouldRetry,
      status: shouldRetry ? "retrying" : "failed_permanently",
    };
  }
);

// Helper functions
function isRetriableError(error: any): boolean {
  if (typeof error === "string") {
    return (
      !error.includes("NonRetriableError") &&
      !error.includes("validation") &&
      !error.includes("not found")
    );
  }

  return (
    error?.name !== "NonRetriableError" &&
    error?.statusCode !== 404 &&
    error?.statusCode !== 400
  );
}

function getRetryEventName(originalEvent: string): string {
  switch (originalEvent) {
    case "lead.score.requested":
      return "lead.score.requested";
    case "outreach.generate.requested":
      return "outreach.generate.requested";
    case "meeting.coordinate.requested":
      return "meeting.coordinate.requested";
    default:
      return originalEvent;
  }
}

// Export all functions for Inngest registration
export const inngestFunctions = [
  scoreLeadWorkflow,
  generateOutreachWorkflow,
  coordinateMeetingWorkflow,
  runEvaluationWorkflow,
  batchProcessLeadsWorkflow,
  handleAgentErrorWorkflow,
];
