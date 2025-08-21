import { NextRequest, NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";
import { db, leads, scoringConfigs, users } from "@/lib/db";
import { eq } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Verify lead exists
    const lead = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);
      
    // 🔍 DEBUG
    console.log("🔍 DEBUG Score Route - Lead query result:", lead.length, "results");
    
    if (lead.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Get default scoring config
    const config = await db
      .select()
      .from(scoringConfigs)
      .where(eq(scoringConfigs.isDefault, true))
      .limit(1);

    if (config.length === 0) {
      return NextResponse.json(
        { error: "No default scoring config found" },
        { status: 500 }
      );
    }

    // Get default user (in a real app, this would come from auth)
    const user = await db.select().from(users).limit(1);
    if (user.length === 0) {
      return NextResponse.json({ error: "No users found" }, { status: 500 });
    }

    // Trigger Inngest function
    const event = await inngest.send({
      name: "lead.score.requested",
      data: {
        leadId,
        configId: config[0].id,
        userId: user[0].id,
      },
    });

    return NextResponse.json({
      success: true,
      eventId: event.ids[0],
      message: "Lead scoring initiated",
    });
  } catch (error) {
    console.error("Error triggering lead scoring:", error);
    return NextResponse.json(
      { error: "Failed to trigger lead scoring" },
      { status: 500 }
    );
  }
}
