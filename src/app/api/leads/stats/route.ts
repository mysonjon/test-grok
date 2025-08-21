import { NextResponse } from "next/server";
import { db, leads } from "@/lib/db";
import { sql, count, eq } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Get total leads
    const totalResult = await db.select({ count: count() }).from(leads);

    const totalLeads = totalResult[0]?.count || 0;

    // Get qualified leads (leads with score >= 70 or stage = QUALIFIED+)
    const qualifiedResult = await db
      .select({ count: count() })
      .from(leads)
      .where(
        sql`${leads.score} >= 70 OR ${leads.stage} IN ('QUALIFIED', 'OUTREACH_DRAFTED', 'MEETING_PROPOSED', 'WON')`
      );

    const qualifiedLeads = qualifiedResult[0]?.count || 0;

    // Get meetings scheduled (MEETING_PROPOSED + WON)
    const meetingsResult = await db
      .select({ count: count() })
      .from(leads)
      .where(sql`${leads.stage} IN ('MEETING_PROPOSED', 'WON')`);

    const meetingsScheduled = meetingsResult[0]?.count || 0;

    // Calculate pipeline value (qualified leads * average deal size)
    // Using industry standard of $25k average deal for B2B SaaS
    const avgDealSize = 25000;
    const pipelineValue = qualifiedLeads * avgDealSize;

    return NextResponse.json({
      totalLeads,
      qualifiedLeads,
      meetingsScheduled,
      pipelineValue,
    });
  } catch (error) {
    console.error("Error fetching lead stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch lead statistics" },
      { status: 500 }
    );
  }
}
