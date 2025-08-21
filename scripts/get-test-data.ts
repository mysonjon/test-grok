#!/usr/bin/env tsx

import {
  db,
  leads,
  companies,
  scoringConfigs,
  users,
  settings,
} from "../src/lib/db";

async function getTestData() {
  console.log("🔍 Fetching test data from database...\n");

  try {
    // Get users
    const usersData = await db.select().from(users).limit(3);
    console.log("👥 Users:");
    usersData.forEach((user) => {
      console.log(
        `  - ID: ${user.id}, Name: ${user.name}, Email: ${user.email}`
      );
    });

    // Get companies
    const companiesData = await db.select().from(companies).limit(5);
    console.log("\n🏢 Companies:");
    companiesData.forEach((company) => {
      console.log(
        `  - ID: ${company.id}, Name: ${company.name}, Industry: ${company.industry}`
      );
    });

    // Get leads
    const leadsData = await db.select().from(leads).limit(10);
    console.log("\n👤 Leads:");
    leadsData.forEach((lead) => {
      console.log(
        `  - ID: ${lead.id}, Name: ${lead.firstName} ${lead.lastName}, Stage: ${lead.stage}, Score: ${lead.score}`
      );
    });

    // Get scoring configs
    const configsData = await db.select().from(scoringConfigs).limit(3);
    console.log("\n⚙️  Scoring Configs:");
    configsData.forEach((config) => {
      console.log(
        `  - ID: ${config.id}, Name: ${config.name}, Default: ${config.isDefault}`
      );
    });

    // Get settings
    const settingsData = await db.select().from(settings).limit(3);
    console.log("\n🔧 Settings:");
    settingsData.forEach((setting) => {
      console.log(
        `  - ID: ${setting.id}, User: ${setting.userId}, Booking: ${setting.bookingLink}`
      );
    });

    // Generate sample test events
    if (leadsData.length > 0 && usersData.length > 0) {
      const sampleLead = leadsData[0];
      const sampleUser = usersData[0];
      const sampleConfig =
        configsData.find((c) => c.isDefault) || configsData[0];

      console.log("\n🧪 Sample Test Events:");
      console.log("\n1. Lead Scoring Event:");
      console.log(
        JSON.stringify(
          {
            name: "lead.score.requested",
            data: {
              leadId: sampleLead.id,
              configId: sampleConfig?.id,
              userId: sampleUser.id,
            },
          },
          null,
          2
        )
      );

      console.log("\n2. Outreach Generation Event:");
      console.log(
        JSON.stringify(
          {
            name: "outreach.generate.requested",
            data: {
              leadId: sampleLead.id,
              userId: sampleUser.id,
            },
          },
          null,
          2
        )
      );

      console.log("\n3. Batch Processing Event:");
      console.log(
        JSON.stringify(
          {
            name: "leads.batch.process",
            data: {
              leadIds: leadsData.slice(0, 3).map((l) => l.id),
              action: "score",
              userId: sampleUser.id,
              configId: sampleConfig?.id,
            },
          },
          null,
          2
        )
      );

      console.log("\n4. Meeting Coordination Event:");
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(14, 0, 0, 0);

      console.log(
        JSON.stringify(
          {
            name: "meeting.coordinate.requested",
            data: {
              leadId: sampleLead.id,
              selectedSlots: [
                tomorrow.toISOString(),
                new Date(
                  tomorrow.getTime() + 24 * 60 * 60 * 1000
                ).toISOString(),
              ],
              userId: sampleUser.id,
            },
          },
          null,
          2
        )
      );

      console.log("\n5. Evaluation Run Event:");
      console.log(
        JSON.stringify(
          {
            name: "evaluation.run.requested",
            data: {
              evalRunId: "test-eval-" + Date.now(),
              promptVersionA: "score_v1",
              promptVersionB: "score_v2",
              modelVersion: "grok-1.0",
              testCases: [
                {
                  caseKey: `lead_${sampleLead.id}_scoring`,
                  type: "scoring",
                  input: {
                    lead: {
                      firstName: sampleLead.firstName,
                      lastName: sampleLead.lastName,
                      title: sampleLead.title,
                      email: sampleLead.email,
                    },
                    company:
                      companiesData.find(
                        (c) => c.id === sampleLead.companyId
                      ) || companiesData[0],
                  },
                  expected: {
                    score_range: [70, 90],
                    label: "QUALIFIED",
                    must_include_criteria: ["seniority", "role_match"],
                  },
                  outputA: {
                    score: 85,
                    rationale: ["Test scoring output A"],
                    matched_criteria: [
                      { id: "seniority", explanation: "Test" },
                    ],
                    disqualifiers: [],
                  },
                  outputB: {
                    score: 82,
                    rationale: ["Test scoring output B"],
                    matched_criteria: [
                      { id: "role_match", explanation: "Test" },
                    ],
                    disqualifiers: [],
                  },
                },
              ],
            },
          },
          null,
          2
        )
      );
    }

    console.log("\n✅ Test data retrieved successfully!");
    console.log(
      "\n📝 Copy and paste the sample events above into the Inngest dev server to test!"
    );
  } catch (error) {
    console.error("❌ Error fetching test data:", error);
    process.exit(1);
  }
}

getTestData().catch(console.error);
