import { NextRequest, NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";
import { db, leads, users, interactions } from "@/lib/db";
import { eq, desc, and } from "drizzle-orm";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Verify lead exists and has outreach drafted
    const lead = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);
    if (lead.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (lead[0].stage !== "OUTREACH_DRAFTED") {
      return NextResponse.json(
        {
          error: "Lead must have outreach drafted before coordinating meeting",
        },
        { status: 400 }
      );
    }

    // Get default user (in a real app, this would come from auth)
    const user = await db.select().from(users).limit(1);
    if (user.length === 0) {
      return NextResponse.json({ error: "No users found" }, { status: 500 });
    }

    // Generate some default meeting slots (next few business days)
    const now = new Date();
    const slots = [];
    for (let i = 1; i <= 5; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() + i);
      // Skip weekends
      if (date.getDay() !== 0 && date.getDay() !== 6) {
        date.setHours(14, 0, 0, 0); // 2 PM
        slots.push(date.toISOString());
        if (slots.length >= 3) break;
      }
    }

    // Trigger Inngest function
    const event = await inngest.send({
      name: "meeting.coordinate.requested",
      data: {
        leadId,
        selectedSlots: slots,
        userId: user[0].id,
      },
    });

    return NextResponse.json({
      success: true,
      eventId: event.ids[0],
      message: "Meeting coordination initiated",
      proposedSlots: slots,
    });
  } catch (error) {
    console.error("Error triggering meeting coordination:", error);
    return NextResponse.json(
      { error: "Failed to trigger meeting coordination" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Get the latest meeting suggestion for this lead
    const meetingSuggestion = await db
      .select()
      .from(interactions)
      .where(
        and(
          eq(interactions.leadId, leadId),
          eq(interactions.type, "MEETING_SUGGESTION")
        )
      )
      .orderBy(desc(interactions.createdAt))
      .limit(1);

    if (meetingSuggestion.length === 0) {
      return NextResponse.json({
        hasMeeting: false,
        message: "No meeting proposal found",
      });
    }

    const suggestion = meetingSuggestion[0];
    const payload = suggestion.payload as any;

    return NextResponse.json({
      hasMeeting: true,
      proposedSlots: payload?.proposedSlots || [],
      message: payload?.message || "Meeting proposal available",
      createdAt: suggestion.createdAt?.toISOString(),
      createdBy: suggestion.createdBy,
    });
  } catch (error) {
    console.error("Error fetching meeting data:", error);
    return NextResponse.json(
      { error: "Failed to fetch meeting data" },
      { status: 500 }
    );
  }
}
