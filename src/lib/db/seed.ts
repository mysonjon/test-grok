import { db } from "./index";
import {
  users,
  companies,
  leads,
  scoringConfigs,
  settings,
  messageTemplates,
  evalRuns,
  evalCases,
} from "./schema";
import {
  generateId,
  defaultScoringWeights,
  defaultScoringRules,
} from "./utils";

export async function seedDatabase() {
  console.log("🌱 Seeding database...");

  // Check if data already exists
  const existingUsers = await db.select().from(users).limit(1);
  if (existingUsers.length > 0) {
    console.log("⏭️  Database already seeded, skipping...");
    return;
  }

  // Create default user
  const defaultUser = {
    id: generateId(),
    email: "demo@grok-sdr.com",
    name: "Demo User",
    role: "sales_rep",
  };

  await db.insert(users).values(defaultUser);
  console.log("✅ Created default user");

  // Create default scoring config
  const defaultConfig = {
    id: generateId(),
    userId: defaultUser.id,
    name: "Default Scoring",
    isDefault: true,
    weights: defaultScoringWeights,
    thresholdQualified: 70,
    rules: defaultScoringRules,
  };

  await db.insert(scoringConfigs).values(defaultConfig);
  console.log("✅ Created default scoring config");

  // Create user settings
  const defaultSettings = {
    id: generateId(),
    userId: defaultUser.id,
    bookingLink: "https://calendly.com/demo-sdr/30min",
    timeZone: "America/New_York",
    complianceNotes:
      "Follow CAN-SPAM guidelines. Always include unsubscribe link.",
  };

  await db.insert(settings).values(defaultSettings);
  console.log("✅ Created user settings");

  // Create sample companies
  const sampleCompanies = [
    {
      id: generateId(),
      name: "TechCorp Solutions",
      domain: "techcorp.com",
      industry: "Technology",
      size: "201-500",
      hqLocation: "San Francisco, CA",
      notes: "Fast-growing SaaS company focused on enterprise solutions",
    },
    {
      id: generateId(),
      name: "HealthCare Plus",
      domain: "healthcareplus.com",
      industry: "Healthcare",
      size: "51-200",
      hqLocation: "Boston, MA",
      notes: "Digital health platform with strong growth trajectory",
    },
    {
      id: generateId(),
      name: "FinanceFirst Bank",
      domain: "financefirst.com",
      industry: "Financial Services",
      size: "1001-5000",
      hqLocation: "New York, NY",
      notes: "Traditional bank looking to modernize with AI solutions",
    },
    {
      id: generateId(),
      name: "ManufacturingMax",
      domain: "manufacturingmax.com",
      industry: "Manufacturing",
      size: "501-1000",
      hqLocation: "Detroit, MI",
      notes: "Industrial automation company, potential for AI integration",
    },
    {
      id: generateId(),
      name: "RetailRocket",
      domain: "retailrocket.com",
      industry: "Retail",
      size: "11-50",
      hqLocation: "Austin, TX",
      notes: "E-commerce startup with innovative customer experience focus",
    },
  ];

  await db.insert(companies).values(sampleCompanies);
  console.log("✅ Created sample companies");

  // Create sample leads
  const sampleLeads = [
    {
      id: generateId(),
      companyId: sampleCompanies[0].id,
      firstName: "Sarah",
      lastName: "Johnson",
      title: "VP of Engineering",
      email: "sarah.johnson@techcorp.com",
      linkedinUrl: "https://linkedin.com/in/sarahjohnson",
      phone: "+1-555-0101",
      location: "San Francisco, CA",
      source: "linkedin",
      tags: "technical,decision-maker,ai-interested",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[1].id,
      firstName: "Michael",
      lastName: "Chen",
      title: "CTO",
      email: "michael.chen@healthcareplus.com",
      linkedinUrl: "https://linkedin.com/in/michaelchen",
      phone: "+1-555-0102",
      location: "Boston, MA",
      source: "referral",
      tags: "technical,c-suite,healthcare",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[2].id,
      firstName: "Jennifer",
      lastName: "Rodriguez",
      title: "Director of Digital Innovation",
      email: "j.rodriguez@financefirst.com",
      linkedinUrl: "https://linkedin.com/in/jrodriguez",
      phone: "+1-555-0103",
      location: "New York, NY",
      source: "cold_outreach",
      tags: "innovation,banking,digital-transformation",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[3].id,
      firstName: "David",
      lastName: "Kim",
      title: "Head of Technology",
      email: "david.kim@manufacturingmax.com",
      linkedinUrl: "https://linkedin.com/in/davidkim",
      phone: "+1-555-0104",
      location: "Detroit, MI",
      source: "event",
      tags: "manufacturing,automation,efficiency",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[4].id,
      firstName: "Emily",
      lastName: "Watson",
      title: "Founder & CEO",
      email: "emily@retailrocket.com",
      linkedinUrl: "https://linkedin.com/in/emilywatson",
      phone: "+1-555-0105",
      location: "Austin, TX",
      source: "web_form",
      tags: "founder,e-commerce,growth-stage",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[0].id,
      firstName: "Robert",
      lastName: "Thompson",
      title: "Engineering Manager",
      email: "robert.thompson@techcorp.com",
      linkedinUrl: "https://linkedin.com/in/robertthompson",
      phone: "+1-555-0106",
      location: "San Francisco, CA",
      source: "linkedin",
      tags: "technical,manager,team-lead",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[1].id,
      firstName: "Lisa",
      lastName: "Park",
      title: "Product Manager",
      email: "lisa.park@healthcareplus.com",
      linkedinUrl: "https://linkedin.com/in/lisapark",
      phone: "+1-555-0107",
      location: "Boston, MA",
      source: "referral",
      tags: "product,healthcare,user-experience",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[2].id,
      firstName: "James",
      lastName: "Wilson",
      title: "VP of Technology",
      email: "james.wilson@financefirst.com",
      linkedinUrl: "https://linkedin.com/in/jameswilson",
      phone: "+1-555-0108",
      location: "New York, NY",
      source: "cold_outreach",
      tags: "vp,technology,financial-services",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[3].id,
      firstName: "Maria",
      lastName: "Garcia",
      title: "Operations Director",
      email: "maria.garcia@manufacturingmax.com",
      linkedinUrl: "https://linkedin.com/in/mariagarcia",
      phone: "+1-555-0109",
      location: "Detroit, MI",
      source: "event",
      tags: "operations,efficiency,process-improvement",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
    {
      id: generateId(),
      companyId: sampleCompanies[4].id,
      firstName: "Alex",
      lastName: "Brown",
      title: "Head of Growth",
      email: "alex.brown@retailrocket.com",
      linkedinUrl: "https://linkedin.com/in/alexbrown",
      phone: "+1-555-0110",
      location: "Austin, TX",
      source: "web_form",
      tags: "growth,marketing,data-driven",
      ownerUserId: defaultUser.id,
      stage: "NEW",
    },
  ];

  await db.insert(leads).values(sampleLeads);
  console.log("✅ Created sample leads");

  // Create message templates
  const templates = [
    {
      id: generateId(),
      name: "Professional Outreach",
      systemStyleNotes:
        "Professional, concise, value-focused. Avoid jargon. Include specific company/role references.",
      constraints: {
        tone: "professional",
        length: "medium",
        personalizations: ["company_name", "role", "industry"],
        cta_style: "soft_ask",
      },
    },
    {
      id: generateId(),
      name: "Technical Decision Maker",
      systemStyleNotes:
        "Technical but accessible. Focus on capabilities and technical benefits. Use industry terminology appropriately.",
      constraints: {
        tone: "technical",
        length: "detailed",
        personalizations: [
          "technical_role",
          "company_tech_stack",
          "industry_challenges",
        ],
        cta_style: "demo_focused",
      },
    },
  ];

  await db.insert(messageTemplates).values(templates);
  console.log("✅ Created message templates");

  // Create evaluation test cases
  const evalRun = {
    id: generateId(),
    name: "Baseline Evaluation",
    promptVersionA: "score_v1",
    promptVersionB: "score_v2",
    modelVersion: "grok-1.0",
    status: "PENDING" as const,
  };

  await db.insert(evalRuns).values(evalRun);

  // Create sample evaluation cases
  const evalTestCases = [
    {
      id: generateId(),
      evalRunId: evalRun.id,
      caseKey: "lead_vp_tech_qualified",
      input: {
        lead: sampleLeads[0], // Sarah Johnson, VP Engineering
        company: sampleCompanies[0], // TechCorp
        expectedScore: 85,
        expectedLabel: "QUALIFIED",
      },
      expected: {
        score_range: [80, 90],
        label: "QUALIFIED",
        must_include_criteria: ["seniority", "technical_role", "company_size"],
      },
      variant: "A",
      status: "PENDING" as const,
    },
    {
      id: generateId(),
      evalRunId: evalRun.id,
      caseKey: "lead_cto_high_qualified",
      input: {
        lead: sampleLeads[1], // Michael Chen, CTO
        company: sampleCompanies[1], // HealthCare Plus
        expectedScore: 90,
        expectedLabel: "QUALIFIED",
      },
      expected: {
        score_range: [85, 95],
        label: "QUALIFIED",
        must_include_criteria: ["c_suite", "technical_role", "industry_fit"],
      },
      variant: "A",
      status: "PENDING" as const,
    },
    {
      id: generateId(),
      evalRunId: evalRun.id,
      caseKey: "lead_director_medium_qualified",
      input: {
        lead: sampleLeads[2], // Jennifer Rodriguez, Director
        company: sampleCompanies[2], // FinanceFirst
        expectedScore: 75,
        expectedLabel: "QUALIFIED",
      },
      expected: {
        score_range: [70, 80],
        label: "QUALIFIED",
        must_include_criteria: [
          "director_level",
          "innovation_role",
          "large_company",
        ],
      },
      variant: "A",
      status: "PENDING" as const,
    },
  ];

  await db.insert(evalCases).values(evalTestCases);
  console.log("✅ Created evaluation test cases");

  console.log("🎉 Database seeded successfully!");
}

// Only run seed if this file is executed directly
if (require.main === module) {
  seedDatabase().catch(console.error);
}
