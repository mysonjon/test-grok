import { NextRequest, NextResponse } from "next/server";
import { db, interactions, agentRuns } from "@/lib/db";
import { eq, desc, or } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: leadId } = await params;

    // Fetch interactions for this lead
    const leadInteractions = await db
      .select()
      .from(interactions)
      .where(eq(interactions.leadId, leadId))
      .orderBy(desc(interactions.createdAt));

    // Fetch agent runs for this lead
    const leadAgentRuns = await db
      .select()
      .from(agentRuns)
      .where(eq(agentRuns.leadId, leadId))
      .orderBy(desc(agentRuns.createdAt));

    // Combine and format activities
    const activities = [
      // Map interactions
      ...leadInteractions.map((interaction) => {
        const payload = interaction.payload as any;
        return {
          id: interaction.id,
          type: interaction.type,
          content: payload?.message || "No content",
          createdAt: interaction.createdAt.toISOString(),
          createdBy: interaction.createdBy || "system",
          metadata: payload || {},
        };
      }),

      // Map agent runs
      ...leadAgentRuns.map((run) => {
        const output = run.output as any;
        const metadata: any = {};

        if (run.type === "SCORE_LEAD" && output?.score) {
          metadata.score = output.score;
        }

        return {
          id: run.id,
          type: run.type === "SCORE_LEAD" ? "SCORE_GENERATED" : run.type,
          content:
            run.status === "SUCCEEDED"
              ? `${run.type
                  .toLowerCase()
                  .replace(/_/g, " ")} completed successfully`
              : `${run.type
                  .toLowerCase()
                  .replace(/_/g, " ")} ${run.status.toLowerCase()}`,
          createdAt: run.createdAt.toISOString(),
          createdBy: "AI Agent",
          metadata,
        };
      }),
    ]
      // Sort all activities by date (newest first)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      // Limit to last 50 activities
      .slice(0, 50);

    return NextResponse.json({
      activities,
      total: activities.length,
    });
  } catch (error) {
    console.error("Error fetching lead activities:", error);
    return NextResponse.json(
      { error: "Failed to fetch activities" },
      { status: 500 }
    );
  }
}
