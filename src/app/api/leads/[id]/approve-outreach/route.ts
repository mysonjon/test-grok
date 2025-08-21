import { NextRequest, NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const leadId = params.id;
    const body = await request.json();
    const { approved, outreach } = body;

    // Validate input
    if (approved === undefined) {
      return NextResponse.json(
        { error: "Approval status is required" },
        { status: 400 }
      );
    }

    // Trigger the outreach approval workflow
    await inngest.send({
      name: "outreach.approve.requested",
      data: {
        leadId,
        approved,
        outreach,
        userId: "current-user", // In real app, get from auth
      },
    });

    return NextResponse.json({
      success: true,
      message: approved
        ? "Outreach approved and sent"
        : "Outreach rejected for revision",
      leadId,
      approved,
    });
  } catch (error) {
    console.error("Error processing outreach approval:", error);
    return NextResponse.json(
      { error: "Failed to process approval" },
      { status: 500 }
    );
  }
}
