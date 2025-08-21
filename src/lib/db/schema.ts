import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  real,
  blob,
} from "drizzle-orm/sqlite-core";

// Users table
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default("sales_rep"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Companies table
export const companies = sqliteTable("companies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  domain: text("domain"),
  industry: text("industry"),
  size: text("size"), // e.g., "1-10", "11-50", "51-200", etc.
  hqLocation: text("hq_location"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Lead pipeline stages enum
export const leadStages = [
  "NEW",
  "QUALIFIED",
  "OUTREACH_DRAFTED",
  "MEETING_PROPOSED",
  "WON",
  "LOST",
] as const;

export type LeadStage = (typeof leadStages)[number];

// Leads table
export const leads = sqliteTable("leads", {
  id: text("id").primaryKey(),
  companyId: text("company_id").references(() => companies.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  title: text("title"),
  email: text("email").notNull(),
  linkedinUrl: text("linkedin_url"),
  phone: text("phone"),
  location: text("location"),
  source: text("source").notNull().default("manual"), // csv, manual, api
  tags: text("tags"), // CSV format
  ownerUserId: text("owner_user_id").references(() => users.id),
  stage: text("stage").notNull().default("NEW"),
  score: integer("score").default(0), // 0-100
  scoreBreakdown: text("score_breakdown", { mode: "json" }), // JSON object
  lastScoredAt: integer("last_scored_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Scoring configurations
export const scoringConfigs = sqliteTable("scoring_configs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id),
  name: text("name").notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).default(false),
  weights: text("weights", { mode: "json" }).notNull(), // JSON object with scoring weights
  thresholdQualified: integer("threshold_qualified").notNull().default(70),
  rules: text("rules", { mode: "json" }), // JSON object with pass/fail rules
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Interaction types
export const interactionTypes = [
  "SYSTEM_NOTE",
  "EMAIL_DRAFT",
  "EMAIL_SENT",
  "CALL_NOTE",
  "MEETING_SUGGESTION",
  "MEETING_PROPOSED",
  "OUTREACH_REJECTED",
  "WEB_VISIT",
] as const;

export type InteractionType = (typeof interactionTypes)[number];

// Interactions table (activity log)
export const interactions = sqliteTable("interactions", {
  id: text("id").primaryKey(),
  leadId: text("lead_id")
    .references(() => leads.id)
    .notNull(),
  type: text("type").notNull(),
  payload: text("payload", { mode: "json" }), // JSON object with interaction data
  createdBy: text("created_by").notNull().default("system"), // system or user_id
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Agent run types and statuses
export const agentRunTypes = [
  "SCORE_LEAD",
  "DRAFT_EMAIL",
  "FOLLOWUP",
  "MEETING_SUGGEST",
  "EVAL_CASE",
] as const;

export const agentRunStatuses = ["PENDING", "SUCCEEDED", "FAILED"] as const;

export type AgentRunType = (typeof agentRunTypes)[number];
export type AgentRunStatus = (typeof agentRunStatuses)[number];

// Agent runs table (execution tracking)
export const agentRuns = sqliteTable("agent_runs", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  status: text("status").notNull().default("PENDING"),
  input: text("input", { mode: "json" }), // JSON object
  output: text("output", { mode: "json" }), // JSON object
  error: text("error"),
  modelVersion: text("model_version"),
  promptVersion: text("prompt_version"),
  leadId: text("lead_id").references(() => leads.id), // nullable for eval runs
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// Do not contact list
export const doNotContact = sqliteTable("do_not_contact", {
  id: text("id").primaryKey(),
  email: text("email"),
  domain: text("domain"),
  reason: text("reason").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Evaluation runs
export const evalRuns = sqliteTable("eval_runs", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  promptVersionA: text("prompt_version_a").notNull(),
  promptVersionB: text("prompt_version_b"), // nullable for single variant tests
  modelVersion: text("model_version").notNull(),
  status: text("status").notNull().default("PENDING"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// Evaluation cases
export const evalCases = sqliteTable("eval_cases", {
  id: text("id").primaryKey(),
  evalRunId: text("eval_run_id")
    .references(() => evalRuns.id)
    .notNull(),
  caseKey: text("case_key").notNull(), // e.g., "lead_23_email"
  input: text("input", { mode: "json" }).notNull(), // JSON object with test input
  expected: text("expected", { mode: "json" }), // JSON object with expected labels/heuristics
  variant: text("variant").notNull(), // "A" or "B"
  output: text("output", { mode: "json" }), // JSON object with model output
  scores: text("scores", { mode: "json" }), // JSON object with computed metrics
  status: text("status").notNull().default("PENDING"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// Message templates (optional styling)
export const messageTemplates = sqliteTable("message_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  systemStyleNotes: text("system_style_notes"),
  constraints: text("constraints", { mode: "json" }), // JSON object
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// User settings
export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .references(() => users.id)
    .notNull(),
  bookingLink: text("booking_link"),
  timeZone: text("time_zone").default("America/New_York"),
  complianceNotes: text("compliance_notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`
  ),
});

// Export types for TypeScript
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;

export type ScoringConfig = typeof scoringConfigs.$inferSelect;
export type NewScoringConfig = typeof scoringConfigs.$inferInsert;

export type Interaction = typeof interactions.$inferSelect;
export type NewInteraction = typeof interactions.$inferInsert;

export type AgentRun = typeof agentRuns.$inferSelect;
export type NewAgentRun = typeof agentRuns.$inferInsert;

export type DoNotContact = typeof doNotContact.$inferSelect;
export type NewDoNotContact = typeof doNotContact.$inferInsert;

export type EvalRun = typeof evalRuns.$inferSelect;
export type NewEvalRun = typeof evalRuns.$inferInsert;

export type EvalCase = typeof evalCases.$inferSelect;
export type NewEvalCase = typeof evalCases.$inferInsert;

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type NewMessageTemplate = typeof messageTemplates.$inferInsert;

export type Settings = typeof settings.$inferSelect;
export type NewSettings = typeof settings.$inferInsert;
