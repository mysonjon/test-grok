import { nanoid } from "nanoid";

// Generate unique IDs for database records
export function generateId(): string {
  return nanoid();
}

// Default scoring weights
export const defaultScoringWeights = {
  seniority: 0.25, // 25% - Job title/seniority level
  roleMatch: 0.2, // 20% - How well role matches target
  companySize: 0.15, // 15% - Company size fit
  industryMatch: 0.15, // 15% - Industry relevance
  techFit: 0.1, // 10% - Technology/product fit
  geography: 0.1, // 10% - Geographic location
  intentSignals: 0.05, // 5% - Intent signals (if any)
};

// Default scoring rules
export const defaultScoringRules = {
  disqualifiers: [
    { field: "email", condition: "missing", action: "fail" },
    { field: "company.domain", condition: "blacklisted", action: "fail" },
  ],
  qualifiers: [
    {
      field: "title",
      condition: "contains",
      values: ["VP", "Director", "Manager", "Head"],
      weight: 1.2,
    },
    {
      field: "company.size",
      condition: "in",
      values: ["51-200", "201-500", "501-1000"],
      weight: 1.1,
    },
  ],
};

// Lead stage progression rules
export const stageProgression = {
  NEW: "QUALIFIED",
  QUALIFIED: "OUTREACH_DRAFTED",
  OUTREACH_DRAFTED: "MEETING_PROPOSED",
  MEETING_PROPOSED: ["WON", "LOST"],
} as const;

// Email template constraints
export const emailConstraints = {
  subject: {
    minLength: 5,
    maxLength: 60,
    required: true,
  },
  body: {
    minWords: 90,
    maxWords: 220,
    required: true,
  },
  cta: {
    required: true,
    mustIncludeBookingLink: true,
  },
  factsUsed: {
    minCount: 2,
    mustBeFromContext: true,
  },
};

// Evaluation metrics thresholds
export const evalThresholds = {
  jsonValidityRate: 0.95, // 95% outputs must be valid JSON
  personalizationDepth: 2, // At least 2 verified facts per email
  styleCompliance: 0.9, // 90% must meet style constraints
  classificationF1: 0.8, // 80% F1 score on qualification
  avgLatency: 5000, // Under 5 seconds average
};

// Business hours for meeting scheduling (EST)
export const businessHours = {
  start: 9, // 9 AM
  end: 17, // 5 PM
  timezone: "America/New_York",
  daysOfWeek: [1, 2, 3, 4, 5], // Monday-Friday
};

// Compliance keywords to avoid
export const complianceKeywords = [
  "guaranteed",
  "risk-free",
  "no obligation",
  "act now",
  "limited time",
  "exclusive deal",
  "secret",
  "urgent",
];

// Industry categories for classification
export const industryCategories = [
  "Technology",
  "Healthcare",
  "Financial Services",
  "Manufacturing",
  "Retail",
  "Education",
  "Government",
  "Non-profit",
  "Consulting",
  "Media",
  "Real Estate",
  "Other",
];

// Company size categories
export const companySizeCategories = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1001-5000",
  "5000+",
];

// Lead source types
export const leadSources = [
  "csv_upload",
  "manual_entry",
  "api_import",
  "web_form",
  "linkedin",
  "referral",
  "event",
  "cold_outreach",
];

// Interaction payload types for type safety
export interface EmailDraftPayload {
  subject: string;
  body: string;
  cta: string;
  factsUsed: string[];
  proposedSlots: string[];
  bookingLink?: string;
}

export interface EmailSentPayload {
  subject: string;
  body: string;
  sentAt: string;
  provider: string;
}

export interface SystemNotePayload {
  message: string;
  data?: Record<string, any>;
}

export interface MeetingSuggestionPayload {
  proposedSlots: string[];
  bookingLink: string;
  message: string;
}

// Agent run input/output types
export interface ScoringInput {
  leadId: string;
  configId: string;
  context: {
    lead: any;
    company: any;
  };
}

export interface ScoringOutput {
  score: number;
  rationale: string[];
  matchedCriteria: Array<{ id: string; explanation: string }>;
  disqualifiers: Array<{ id: string; explanation: string }>;
}

export interface EmailDraftInput {
  leadId: string;
  templateId?: string;
  context: {
    lead: any;
    company: any;
    priorInteractions: any[];
  };
}

export interface EmailDraftOutput {
  subject: string;
  body: string;
  cta: string;
  factsUsed: string[];
  readingGradeLevel: number;
  variantStyle: string;
}
