import { z } from "zod";
import { createAgent, createTool, grok } from "@inngest/agent-kit";
import { db } from "../db";
import { leads } from "../db/schema";
import { eq } from "drizzle-orm";

// Simple tool to score a lead
const scoreLeadTool = createTool({
  name: "score_lead",
  description: "Score a lead based on their profile and company information",
  parameters: z.object({
    leadId: z.string(),
    score: z.number().min(0).max(100),
    qualified: z.boolean(),
    rationale: z.string(),
  }),
  handler: async ({ leadId, score, qualified, rationale }) => {
    console.log(
      `Scoring lead ${leadId}: ${score}/100, qualified: ${qualified}`
    );

    // Update the lead in the database
    await db
      .update(leads)
      .set({
        score,
        stage: qualified ? "QUALIFIED" : "NEW",
        lastScoredAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId));

    return {
      leadId,
      score,
      qualified,
      rationale,
      updated: true,
    };
  },
});

// Simple tool to get lead data
const getLeadTool = createTool({
  name: "get_lead",
  description: "Get lead information from the database",
  parameters: z.object({
    leadId: z.string(),
  }),
  handler: async ({ leadId }) => {
    const result = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);

    if (result.length === 0) {
      throw new Error(`Lead not found: ${leadId}`);
    }

    return result[0];
  },
});

// Simple tool to generate outreach
const generateOutreachTool = createTool({
  name: "generate_outreach",
  description: "Generate personalized outreach email for a lead",
  parameters: z.object({
    leadId: z.string(),
    subject: z.string(),
    body: z.string(),
    cta: z.string(),
  }),
  handler: async ({ leadId, subject, body, cta }) => {
    console.log(`Generating outreach for lead ${leadId}`);

    const { generateId } = await import("@/lib/db/utils");
    const { interactions } = await import("@/lib/db");

    // Update lead stage to OUTREACH_DRAFTED
    await db
      .update(leads)
      .set({
        stage: "OUTREACH_DRAFTED",
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId));

    // Create interaction record for outreach draft
    await db.insert(interactions).values({
      id: generateId(),
      leadId,
      type: "EMAIL_DRAFT",
      payload: {
        subject,
        body,
        cta,
        generatedAt: new Date().toISOString(),
      },
      createdBy: "AI Agent",
    });

    return {
      leadId,
      subject,
      body,
      cta,
      generated: true,
    };
  },
});

// Simple tool to propose meeting
const proposeMeetingTool = createTool({
  name: "propose_meeting",
  description: "Propose meeting slots for a lead",
  parameters: z.object({
    leadId: z.string(),
    proposedSlots: z.array(z.string()),
    message: z.string(),
  }),
  handler: async ({ leadId, proposedSlots, message }) => {
    console.log(`Proposing meeting for lead ${leadId}`);

    const { generateId } = await import("@/lib/db/utils");
    const { interactions } = await import("@/lib/db");

    // Update lead stage to MEETING_PROPOSED
    await db
      .update(leads)
      .set({
        stage: "MEETING_PROPOSED",
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId));

    // Create interaction record for meeting proposal
    await db.insert(interactions).values({
      id: generateId(),
      leadId,
      type: "MEETING_SUGGESTION",
      payload: {
        proposedSlots,
        message,
        generatedAt: new Date().toISOString(),
      },
      createdBy: "AI Agent",
    });

    return {
      leadId,
      proposedSlots,
      message,
      proposed: true,
    };
  },
});

// Simple tool to evaluate output
const evaluateOutputTool = createTool({
  name: "evaluate_output",
  description: "Evaluate the quality of agent output",
  parameters: z.object({
    caseKey: z.string(),
    overallQuality: z.number().min(0).max(1),
    issues: z.array(z.string()),
    recommendations: z.array(z.string()),
  }),
  handler: async ({ caseKey, overallQuality, issues, recommendations }) => {
    console.log(`Evaluating case ${caseKey}: quality ${overallQuality}`);

    return {
      caseKey,
      overallQuality,
      issues,
      recommendations,
      evaluated: true,
    };
  },
});

// Create the simplified SDR agent
export const sdrAgent = createAgent({
  name: "SDR Assistant",
  description:
    "Sales Development Representative for lead scoring, outreach, and meeting coordination",
  system: `You are a Sales Development Representative assistant. You help with lead scoring, outreach generation, meeting coordination, and evaluation.

CAPABILITIES:
1. Score leads based on their profile and seniority
2. Generate personalized outreach emails  
3. Propose meeting slots and coordination
4. Evaluate output quality

When asked to score a lead:
1. Get the lead information using get_lead tool
2. Analyze their title, company, and profile
3. Score them 0-100 based on seniority and role relevance
4. Use score_lead tool to update their score

When asked to generate outreach:
1. Get the lead information using get_lead tool
2. Create personalized subject, body, and call-to-action based on their profile
3. Use generate_outreach tool to save the outreach

When asked to propose meetings:
1. Get the lead information using get_lead tool
2. Suggest 3 appropriate meeting slots (next week, business hours)
3. Create a professional message
4. Use propose_meeting tool to save the proposal

When asked to evaluate:
1. Analyze the given test case and outputs
2. Provide quality score (0-1), issues, and recommendations
3. Use evaluate_output tool to record the evaluation

Scoring criteria:
- C-level executives: 90-100 points
- VPs/Directors: 70-90 points
- Managers: 50-70 points
- Individual contributors: 20-50 points
- Tech/Product roles get higher scores
- "Director of Digital Innovation" = high score (tech + director level)

Always be professional, personalized, and specific in your responses.`,

  tools: [
    getLeadTool,
    scoreLeadTool,
    generateOutreachTool,
    proposeMeetingTool,
    evaluateOutputTool,
  ],

  model: grok({
    model: "grok-4-latest",
    apiKey: process.env.XAI_API_KEY,
    defaultParameters: {
      temperature: 0.1,
    },
  }),
});

export default sdrAgent;
