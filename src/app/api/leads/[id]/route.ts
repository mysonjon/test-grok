import { NextRequest, NextResponse } from "next/server";
import { db, leads, companies } from "@/lib/db";
import { eq } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;

    // Fetch lead with company information
    const result = await db
      .select({
        id: leads.id,
        firstName: leads.firstName,
        lastName: leads.lastName,
        email: leads.email,
        title: leads.title,
        stage: leads.stage,
        score: leads.score,
        createdAt: leads.createdAt,
        lastScoredAt: leads.lastScoredAt,
        companyId: companies.id,
        companyName: companies.name,
        companyIndustry: companies.industry,
      })
      .from(leads)
      .leftJoin(companies, eq(leads.companyId, companies.id))
      .where(eq(leads.id, leadId))
      .limit(1);

    // 🔍 DEBUG
    console.log("🔍 DEBUG Individual Lead - Query result:", result.length, "results");
    if (result.length > 0) {
      console.log("🔍 DEBUG Individual Lead - Found:", { id: result[0].id, firstName: result[0].firstName });
    }

    if (result.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const lead = result[0];

    // Transform the result to match the expected format
    const transformedLead = {
      id: lead.id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      title: lead.title,
      stage: lead.stage,
      score: lead.score,
      createdAt: lead.createdAt,
      lastScoredAt: lead.lastScoredAt,
      company: lead.companyId
        ? {
            id: lead.companyId,
            name: lead.companyName,
            industry: lead.companyIndustry,
          }
        : null,
    };

    return NextResponse.json({
      lead: transformedLead,
    });
  } catch (error) {
    console.error("Error fetching lead:", error);
    return NextResponse.json(
      { error: "Failed to fetch lead" },
      { status: 500 }
    );
  }
}
