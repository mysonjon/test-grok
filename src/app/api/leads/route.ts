import { NextRequest, NextResponse } from "next/server";
import { db, leads, companies } from "@/lib/db";
import { eq } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const stage = searchParams.get("stage");
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    // Build query with conditional where clause (Drizzle pattern)
    const results = await db
      .select({
        id: leads.id,
        firstName: leads.firstName,
        lastName: leads.lastName,
        email: leads.email,
        title: leads.title,
        stage: leads.stage,
        score: leads.score,
        lastScoredAt: leads.lastScoredAt,
        createdAt: leads.createdAt,
        companyId: companies.id,
        companyName: companies.name,
        companyIndustry: companies.industry,
      })
      .from(leads)
      .leftJoin(companies, eq(leads.companyId, companies.id))
      .where(
        stage && stage !== "all" ? eq(leads.stage, stage as any) : undefined
      )
      .limit(limit)
      .offset(offset);

    // Transform results to match UI expectations
    const transformedResults = results.map((lead) => ({
      id: lead.id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      title: lead.title,
      stage: lead.stage,
      score: lead.score,
      lastContactedAt: lead.lastScoredAt, // Use lastScoredAt as fallback for lastContactedAt
      createdAt: lead.createdAt,
      company: {
        id: lead.companyId,
        name: lead.companyName,
        industry: lead.companyIndustry,
      },
    }));

    // Apply search filter (simple text search)
    const filteredResults = search
      ? transformedResults.filter((lead) => {
          const searchLower = search.toLowerCase();
          return (
            lead.firstName.toLowerCase().includes(searchLower) ||
            lead.lastName.toLowerCase().includes(searchLower) ||
            lead.email.toLowerCase().includes(searchLower) ||
            lead.company?.name?.toLowerCase().includes(searchLower)
          );
        })
      : transformedResults;

    // 🔍 DEBUG: Log final response
    console.log("🔍 DEBUG API - Final response first 3:", 
      filteredResults.slice(0, 3).map(r => ({ id: r.id, firstName: r.firstName })));

    return NextResponse.json({
      leads: filteredResults,
      total: filteredResults.length,
      hasMore: results.length === limit,
    });
  } catch (error) {
    console.error("Error fetching leads:", error);
    return NextResponse.json(
      { error: "Failed to fetch leads" },
      { status: 500 }
    );
  }
}
