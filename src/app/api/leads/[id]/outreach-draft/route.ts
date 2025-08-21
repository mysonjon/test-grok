import { NextRequest, NextResponse } from "next/server";
import { db, agentRuns } from "@/lib/db";
import { eq, desc } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Find the most recent outreach generation agent run for this lead
    const latestOutreachRun = await db
      .select()
      .from(agentRuns)
      .where(eq(agentRuns.leadId, leadId))
      .orderBy(desc(agentRuns.createdAt))
      .limit(1);

    if (latestOutreachRun.length === 0) {
      return NextResponse.json(
        { error: "No outreach draft found" },
        { status: 404 }
      );
    }

    const run = latestOutreachRun[0];

    // Parse the output to extract outreach content
    let outreach = null;
    if (run.output && typeof run.output === "object") {
      // The output should contain the structured outreach data
      const output = run.output as any;
      if (output.subject && output.body) {
        outreach = {
          subject: output.subject,
          body: output.body,
          cta:
            output.cta || "Would you be available for a brief call this week?",
          factsUsed: output.facts_used || [],
          readingGradeLevel: output.reading_grade_level || 8,
        };
      }
    }

    if (!outreach) {
      return NextResponse.json(
        { error: "Outreach draft not properly formatted" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      outreach,
      agentRunId: run.id,
      createdAt: run.createdAt,
    });
  } catch (error) {
    console.error("Error fetching outreach draft:", error);
    return NextResponse.json(
      { error: "Failed to fetch outreach draft" },
      { status: 500 }
    );
  }
}
