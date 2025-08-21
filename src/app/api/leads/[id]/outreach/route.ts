import { NextRequest, NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";
import { db, leads, users } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Verify lead exists and is qualified
    const lead = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);
    if (lead.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (lead[0].stage !== "QUALIFIED") {
      return NextResponse.json(
        { error: "Lead must be qualified before generating outreach" },
        { status: 400 }
      );
    }

    // Get default user (in a real app, this would come from auth)
    const user = await db.select().from(users).limit(1);
    if (user.length === 0) {
      return NextResponse.json({ error: "No users found" }, { status: 500 });
    }

    // Trigger Inngest function
    const event = await inngest.send({
      name: "outreach.generate.requested",
      data: {
        leadId,
        userId: user[0].id,
      },
    });

    return NextResponse.json({
      success: true,
      eventId: event.ids[0],
      message: "Outreach generation initiated",
    });
  } catch (error) {
    console.error("Error triggering outreach generation:", error);
    return NextResponse.json(
      { error: "Failed to trigger outreach generation" },
      { status: 500 }
    );
  }
}
