import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import {
  db,
  leads,
  companies,
  interactions,
  agentRuns,
  scoringConfigs,
  doNotContact,
} from "../db";
import { generateId, defaultScoringWeights, businessHours } from "../db/utils";
import { createTool } from "@inngest/agent-kit";

// Database read tools
export const readLeadTool = createTool({
  name: "read_lead",
  description: "Read lead information by ID",
  parameters: z.object({
    leadId: z.string().describe("The ID of the lead to read"),
  }),
  handler: async ({ leadId }, { network, agent, step }) => {
    const leadResult = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);

    if (leadResult.length === 0) {
      throw new Error(`Lead not found: ${leadId}`);
    }

    const lead = leadResult[0];

    // Get company info if available
    let company = null;
    if (lead.companyId) {
      const companyResult = await db
        .select()
        .from(companies)
        .where(eq(companies.id, lead.companyId))
        .limit(1);
      company = companyResult[0] || null;
    }

    return { ...lead, company };
  },
});

export const readCompanyTool = createTool({
  name: "read_company",
  description: "Read company information by ID",
  parameters: z.object({
    companyId: z.string().describe("The ID of the company to read"),
  }),
  handler: async ({ companyId }, { network, agent, step }) => {
    const companyResult = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (companyResult.length === 0) {
      throw new Error(`Company not found: ${companyId}`);
    }

    return companyResult[0];
  },
});

export const readPriorInteractionsTool = createTool({
  name: "read_prior_interactions",
  description: "Read prior interactions for a lead",
  parameters: z.object({
    leadId: z.string().describe("The ID of the lead"),
    limit: z
      .number()
      .optional()
      .default(10)
      .describe("Maximum number of interactions to return"),
  }),
  handler: async ({ leadId, limit = 10 }, { network, agent, step }) => {
    const priorInteractions = await db
      .select()
      .from(interactions)
      .where(eq(interactions.leadId, leadId))
      .orderBy(desc(interactions.createdAt))
      .limit(limit);

    return priorInteractions;
  },
});

// Database write tools
export const updateLeadTool = createTool({
  name: "update_lead",
  description: "Update lead information including stage and score",
  parameters: z.object({
    leadId: z.string().describe("The ID of the lead to update"),
    stage: z.string().optional().describe("New stage for the lead"),
    score: z.number().optional().describe("New score for the lead (0-100)"),
    scoreBreakdown: z
      .record(z.string(), z.any())
      .optional()
      .describe("Detailed score breakdown"),
    notes: z.string().optional().describe("Additional notes"),
  }),
  handler: async (
    { leadId, stage, score, scoreBreakdown, notes },
    { network, agent, step }
  ) => {
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (stage) updateData.stage = stage;
    if (score !== undefined) {
      updateData.score = score;
      updateData.lastScoredAt = new Date();
    }
    if (scoreBreakdown) updateData.scoreBreakdown = scoreBreakdown;

    const [updatedLead] = await db
      .update(leads)
      .set(updateData)
      .where(eq(leads.id, leadId))
      .returning();

    // Log the update as an interaction if notes provided
    if (notes) {
      await db.insert(interactions).values({
        id: generateId(),
        leadId,
        type: "SYSTEM_NOTE",
        payload: { message: notes, updateData },
        createdBy: "system",
      });
    }

    return updatedLead;
  },
});

export const createInteractionTool = createTool({
  name: "create_interaction",
  description: "Create a new interaction record for a lead",
  parameters: z.object({
    leadId: z.string().describe("The ID of the lead"),
    type: z
      .enum([
        "SYSTEM_NOTE",
        "EMAIL_DRAFT",
        "EMAIL_SENT",
        "CALL_NOTE",
        "MEETING_SUGGESTION",
        "WEB_VISIT",
      ])
      .describe("Type of interaction"),
    payload: z.record(z.string(), z.any()).describe("Interaction data payload"),
    createdBy: z
      .string()
      .optional()
      .default("system")
      .describe("Who created the interaction"),
  }),
  handler: async (
    { leadId, type, payload, createdBy },
    { network, agent, step }
  ) => {
    const interaction = {
      id: generateId(),
      leadId,
      type,
      payload,
      createdBy,
    };

    const [created] = await db
      .insert(interactions)
      .values(interaction)
      .returning();
    return created;
  },
});

// Scoring tools
export const calculateScoreTool = createTool({
  name: "calculate_score",
  description:
    "Calculate a deterministic score based on lead attributes and scoring config",
  parameters: z.object({
    leadData: z.record(z.string(), z.any()).describe("Lead attributes"),
    companyData: z.record(z.string(), z.any()).describe("Company attributes"),
    configId: z
      .string()
      .optional()
      .describe("Scoring config ID (uses default if not provided)"),
  }),
  handler: async (
    { leadData, companyData, configId },
    { network, agent, step }
  ) => {
    // Get scoring config
    let configResult;
    if (configId) {
      configResult = await db
        .select()
        .from(scoringConfigs)
        .where(eq(scoringConfigs.id, configId))
        .limit(1);
    } else {
      configResult = await db
        .select()
        .from(scoringConfigs)
        .where(eq(scoringConfigs.isDefault, true))
        .limit(1);
    }

    if (configResult.length === 0) {
      throw new Error("No scoring config found");
    }

    const config = configResult[0];

    const weights = config.weights as typeof defaultScoringWeights;
    let totalScore = 0;
    let maxScore = 0;
    const breakdown: Record<string, number> = {};

    // Seniority scoring
    const seniorityScore = calculateSeniorityScore(leadData.title || "");
    breakdown.seniority = seniorityScore * weights.seniority;
    totalScore += breakdown.seniority;
    maxScore += weights.seniority;

    // Role match scoring
    const roleScore = calculateRoleMatchScore(leadData.title || "");
    breakdown.roleMatch = roleScore * weights.roleMatch;
    totalScore += breakdown.roleMatch;
    maxScore += weights.roleMatch;

    // Company size scoring
    const sizeScore = calculateCompanySizeScore(companyData.size || "");
    breakdown.companySize = sizeScore * weights.companySize;
    totalScore += breakdown.companySize;
    maxScore += weights.companySize;

    // Industry match scoring
    const industryScore = calculateIndustryScore(companyData.industry || "");
    breakdown.industryMatch = industryScore * weights.industryMatch;
    totalScore += breakdown.industryMatch;
    maxScore += weights.industryMatch;

    // Tech fit scoring (simplified)
    const techScore = calculateTechFitScore(
      companyData.industry || "",
      leadData.title || ""
    );
    breakdown.techFit = techScore * weights.techFit;
    totalScore += breakdown.techFit;
    maxScore += weights.techFit;

    // Geography scoring (simplified)
    const geoScore = calculateGeographyScore(
      leadData.location || companyData.hqLocation || ""
    );
    breakdown.geography = geoScore * weights.geography;
    totalScore += breakdown.geography;
    maxScore += weights.geography;

    // Intent signals (placeholder)
    const intentScore = 0.5; // Would be based on real intent data
    breakdown.intentSignals = intentScore * weights.intentSignals;
    totalScore += breakdown.intentSignals;
    maxScore += weights.intentSignals;

    // Normalize to 0-100 scale
    const finalScore = Math.round((totalScore / maxScore) * 100);

    return {
      score: finalScore,
      breakdown,
      config: config.name,
      thresholdQualified: config.thresholdQualified,
    };
  },
});

// Guardrails tools
export const checkContactabilityTool = createTool({
  name: "check_contactability",
  description:
    "Check if a lead can be contacted (not on DNC list, has email, etc.)",
  parameters: z.object({
    email: z.string().describe("Lead email address"),
    domain: z.string().optional().describe("Company domain"),
  }),
  handler: async ({ email, domain }, { network, agent, step }) => {
    // Check do-not-contact list
    const dncResult = await db
      .select()
      .from(doNotContact)
      .where(
        domain
          ? and(eq(doNotContact.email, email), eq(doNotContact.domain, domain))
          : eq(doNotContact.email, email)
      )
      .limit(1);

    const dncCheck = dncResult[0];

    if (dncCheck) {
      return {
        canContact: false,
        reason: `On do-not-contact list: ${dncCheck.reason}`,
        dncEntry: dncCheck,
      };
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        canContact: false,
        reason: "Invalid email format",
      };
    }

    return {
      canContact: true,
      reason: "Contact allowed",
    };
  },
});

// Scheduling tools
export const proposeMeetingSlotsTool = createTool({
  name: "propose_meeting_slots",
  description: "Generate meeting time proposals based on business hours",
  parameters: z.object({
    timeZone: z
      .string()
      .optional()
      .default("America/New_York")
      .describe("Timezone for scheduling"),
    daysOut: z
      .number()
      .optional()
      .default(3)
      .describe("How many days out to propose"),
    slotsPerDay: z
      .number()
      .optional()
      .default(2)
      .describe("Number of slots per day"),
  }),
  handler: async (
    { timeZone, daysOut, slotsPerDay },
    { network, agent, step }
  ) => {
    const slots: string[] = [];
    const now = new Date();

    for (let day = 1; day <= daysOut; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() + day);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) {
        continue;
      }

      for (let slot = 0; slot < slotsPerDay; slot++) {
        const hour = businessHours.start + slot * 3; // 3 hour spacing
        if (hour >= businessHours.end) break;

        const slotTime = new Date(date);
        slotTime.setHours(hour, 0, 0, 0);

        slots.push(slotTime.toISOString());
      }
    }

    return {
      proposedSlots: slots,
      timeZone,
      businessHours,
    };
  },
});

// Agent run tracking
export const recordAgentRunTool = createTool({
  name: "record_agent_run",
  description: "Record the start and completion of an agent run",
  parameters: z.object({
    runId: z
      .string()
      .optional()
      .describe("Existing run ID to update, or omit to create new"),
    type: z
      .enum([
        "SCORE_LEAD",
        "DRAFT_EMAIL",
        "FOLLOWUP",
        "MEETING_SUGGEST",
        "EVAL_CASE",
      ])
      .describe("Type of agent run"),
    status: z.enum(["PENDING", "SUCCEEDED", "FAILED"]).describe("Run status"),
    input: z.record(z.string(), z.any()).optional().describe("Run input data"),
    output: z
      .record(z.string(), z.any())
      .optional()
      .describe("Run output data"),
    error: z.string().optional().describe("Error message if failed"),
    modelVersion: z.string().optional().describe("Model version used"),
    promptVersion: z.string().optional().describe("Prompt version used"),
    leadId: z.string().optional().describe("Associated lead ID"),
  }),
  handler: async (
    {
      runId,
      type,
      status,
      input,
      output,
      error,
      modelVersion,
      promptVersion,
      leadId,
    },
    { network, agent, step }
  ) => {
    if (runId) {
      // Update existing run
      const updateData: any = {
        status,
        completedAt: status !== "PENDING" ? new Date() : undefined,
      };

      if (output) updateData.output = output;
      if (error) updateData.error = error;

      const [updated] = await db
        .update(agentRuns)
        .set(updateData)
        .where(eq(agentRuns.id, runId))
        .returning();

      return updated;
    } else {
      // Create new run
      const run = {
        id: generateId(),
        type,
        status,
        input,
        output,
        error,
        modelVersion,
        promptVersion,
        leadId,
        completedAt: status !== "PENDING" ? new Date() : undefined,
      };

      const [created] = await db.insert(agentRuns).values(run).returning();
      return created;
    }
  },
});

// Helper functions for scoring
function calculateSeniorityScore(title: string): number {
  title = title.toLowerCase();
  if (title.includes("ceo") || title.includes("cto") || title.includes("cfo"))
    return 1.0;
  if (title.includes("vp") || title.includes("vice president")) return 0.9;
  if (title.includes("director") || title.includes("head of")) return 0.8;
  if (title.includes("manager") || title.includes("lead")) return 0.6;
  if (title.includes("senior") || title.includes("sr")) return 0.4;
  return 0.2;
}

function calculateRoleMatchScore(title: string): number {
  title = title.toLowerCase();
  const techRoles = [
    "engineer",
    "developer",
    "technical",
    "technology",
    "tech",
    "cto",
    "vp engineering",
  ];
  const productRoles = ["product", "innovation", "digital"];

  for (const role of techRoles) {
    if (title.includes(role)) return 1.0;
  }
  for (const role of productRoles) {
    if (title.includes(role)) return 0.8;
  }
  return 0.3;
}

function calculateCompanySizeScore(size: string): number {
  switch (size) {
    case "201-500":
    case "501-1000":
      return 1.0;
    case "51-200":
      return 0.8;
    case "1001-5000":
      return 0.7;
    case "11-50":
      return 0.5;
    case "5000+":
      return 0.3;
    case "1-10":
      return 0.2;
    default:
      return 0.5;
  }
}

function calculateIndustryScore(industry: string): number {
  const highFitIndustries = ["Technology", "Healthcare", "Financial Services"];
  const mediumFitIndustries = ["Manufacturing", "Retail", "Media"];

  if (highFitIndustries.includes(industry)) return 1.0;
  if (mediumFitIndustries.includes(industry)) return 0.7;
  return 0.4;
}

function calculateTechFitScore(industry: string, title: string): number {
  const isTechRole =
    title.toLowerCase().includes("tech") ||
    title.toLowerCase().includes("engineer") ||
    title.toLowerCase().includes("developer");
  const isTechIndustry = industry === "Technology";

  if (isTechRole && isTechIndustry) return 1.0;
  if (isTechRole || isTechIndustry) return 0.7;
  return 0.3;
}

function calculateGeographyScore(location: string): number {
  location = location.toLowerCase();
  const highValueRegions = [
    "san francisco",
    "new york",
    "boston",
    "austin",
    "seattle",
  ];
  const mediumValueRegions = ["chicago", "denver", "atlanta", "los angeles"];

  for (const region of highValueRegions) {
    if (location.includes(region)) return 1.0;
  }
  for (const region of mediumValueRegions) {
    if (location.includes(region)) return 0.7;
  }
  return 0.5;
}
