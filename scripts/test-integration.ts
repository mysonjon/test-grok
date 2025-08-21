#!/usr/bin/env tsx

import { db, leads, companies, scoringConfigs, users } from "../src/lib/db";

async function setupIntegrationTest() {
  console.log("🚀 Setting up UI + Agent Integration Test\n");

  try {
    // Get test data
    const usersData = await db.select().from(users).limit(1);
    const companiesData = await db.select().from(companies).limit(1);
    const leadsData = await db.select().from(leads).limit(3);
    const configsData = await db
      .select()
      .from(scoringConfigs)
      .where(scoringConfigs.isDefault === true)
      .limit(1);

    if (leadsData.length === 0 || usersData.length === 0) {
      console.log("❌ No test data found. Run: npm run db:setup");
      process.exit(1);
    }

    const sampleUser = usersData[0];
    const sampleConfig = configsData[0];
    const [lead1, lead2, lead3] = leadsData;

    console.log("📋 Test Setup Ready!");
    console.log(`👤 Test User: ${sampleUser.name} (${sampleUser.id})`);
    console.log(`📊 Scoring Config: ${sampleConfig.name} (${sampleConfig.id})`);
    console.log(`🎯 Test Leads: ${leadsData.length} leads available\n`);

    console.log("🔗 **STEP 1: Start Your Servers**");
    console.log("In Terminal 1: npm run dev");
    console.log("In Terminal 2: npx inngest-cli@latest dev");
    console.log("Then navigate to: http://localhost:3000/leads\n");

    console.log("🧪 **STEP 2: Test Agent Integration from UI**\n");

    console.log("**Test Case 1: Score Lead from UI**");
    console.log(`1. Go to http://localhost:3000/leads`);
    console.log(`2. Find lead: ${lead1.firstName} ${lead1.lastName}`);
    console.log(`3. Click the dropdown (⋯) → "Score Lead"`);
    console.log(`4. Expected Result: Score appears, stage → QUALIFIED\n`);

    console.log(
      "**Test Case 2: Generate Outreach (Only if lead is QUALIFIED)**"
    );
    console.log(
      `1. Find a QUALIFIED lead (should be ${lead1.firstName} after scoring)`
    );
    console.log(`2. Click dropdown → "Generate Outreach"`);
    console.log(
      `3. Expected Result: Stage → OUTREACH_DRAFTED, interaction logged\n`
    );

    console.log(
      "**Test Case 3: Coordinate Meeting (Only if OUTREACH_DRAFTED)**"
    );
    console.log(`1. Find an OUTREACH_DRAFTED lead`);
    console.log(`2. Click dropdown → "Coordinate Meeting"`);
    console.log(`3. Expected Result: Stage → MEETING_PROPOSED\n`);

    console.log("🛠️  **STEP 3: Manual Inngest Testing (Backup)**\n");
    console.log("If UI integration isn't working yet, test agents directly:");
    console.log("Go to: http://localhost:8288");
    console.log("Send these events manually:\n");

    // Score Lead Event
    console.log("**1. Score Lead Event:**");
    console.log(
      JSON.stringify(
        {
          name: "lead.score.requested",
          data: {
            leadId: lead1.id,
            configId: sampleConfig.id,
            userId: sampleUser.id,
          },
        },
        null,
        2
      )
    );

    console.log("\n**2. Outreach Generation Event:**");
    console.log(
      JSON.stringify(
        {
          name: "outreach.generate.requested",
          data: {
            leadId: lead1.id,
            userId: sampleUser.id,
          },
        },
        null,
        2
      )
    );

    console.log("\n**3. Meeting Coordination Event:**");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(14, 0, 0, 0);

    console.log(
      JSON.stringify(
        {
          name: "meeting.coordinate.requested",
          data: {
            leadId: lead1.id,
            selectedSlots: [
              tomorrow.toISOString(),
              new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString(),
            ],
            userId: sampleUser.id,
          },
        },
        null,
        2
      )
    );

    console.log("\n📊 **STEP 4: Monitor Progress**\n");
    console.log("• Inngest Dashboard: http://localhost:8288");
    console.log("• Database Studio: npm run db:studio");
    console.log("• Lead UI: http://localhost:3000/leads");
    console.log("• App Logs: Check your dev server terminal\n");

    console.log("🎯 **Expected End-to-End Flow:**");
    console.log("1. NEW lead → Score (UI) → QUALIFIED");
    console.log("2. QUALIFIED → Generate Outreach (UI) → OUTREACH_DRAFTED");
    console.log(
      "3. OUTREACH_DRAFTED → Coordinate Meeting (UI) → MEETING_PROPOSED"
    );
    console.log("4. All interactions logged in database");
    console.log("5. Agent runs tracked with success/failure status\n");

    console.log("✅ Integration test setup complete!");
    console.log("🚀 Start your servers and begin testing!");
  } catch (error) {
    console.error("❌ Error setting up integration test:", error);
    process.exit(1);
  }
}

setupIntegrationTest().catch(console.error);
