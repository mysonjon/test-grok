import { NextRequest, NextResponse } from "next/server";
import { db, evalRuns, evalCases } from "@/lib/db";
import { desc, eq, count, sql } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    // Fetch evaluation runs
    const results = await db
      .select()
      .from(evalRuns)
      .orderBy(desc(evalRuns.createdAt))
      .limit(limit)
      .offset(offset);

    // Calculate metrics for each evaluation run
    const transformedResults = await Promise.all(
      results.map(async (run) => {
        // Get all evaluation cases for this run
        const cases = await db
          .select()
          .from(evalCases)
          .where(eq(evalCases.evalRunId, run.id));

        // Separate cases by variant
        const casesA = cases.filter((c) => c.variant === "A");
        const casesB = cases.filter((c) => c.variant === "B");

        // Calculate metrics for variant A
        const completedCasesA = casesA.filter((c) => c.status === "SUCCEEDED");
        const avgScoreA =
          completedCasesA.length > 0
            ? completedCasesA.reduce((sum, c) => {
                const scores = c.scores as any;
                return sum + (scores?.overall_quality || 0) * 100;
              }, 0) / completedCasesA.length
            : undefined;

        // Calculate metrics for variant B
        const completedCasesB = casesB.filter((c) => c.status === "SUCCEEDED");
        const avgScoreB =
          completedCasesB.length > 0
            ? completedCasesB.reduce((sum, c) => {
                const scores = c.scores as any;
                return sum + (scores?.overall_quality || 0) * 100;
              }, 0) / completedCasesB.length
            : undefined;

        // Calculate pass rates (assuming pass if score meets expected threshold)
        const passedA = completedCasesA.filter((c) => {
          const scores = c.scores as any;
          const expected = c.expected as any;
          const actualScore = (scores?.overall_quality || 0) * 100;
          const threshold = expected?.score_threshold || expected?.score || 70;
          return actualScore >= threshold;
        }).length;

        const passedB = completedCasesB.filter((c) => {
          const scores = c.scores as any;
          const expected = c.expected as any;
          const actualScore = (scores?.overall_quality || 0) * 100;
          const threshold = expected?.score_threshold || expected?.score || 70;
          return actualScore >= threshold;
        }).length;

        const passRateA =
          completedCasesA.length > 0
            ? (passedA / completedCasesA.length) * 100
            : undefined;
        const passRateB =
          completedCasesB.length > 0
            ? (passedB / completedCasesB.length) * 100
            : undefined;

        // Determine overall winner
        let winner: "A" | "B" | "TIE" | undefined;
        if (avgScoreA !== undefined && avgScoreB !== undefined) {
          if (Math.abs(avgScoreA - avgScoreB) < 2) {
            winner = "TIE";
          } else {
            winner = avgScoreA > avgScoreB ? "A" : "B";
          }
        }

        // Calculate overall pass rate (across both variants)
        const totalCompleted = completedCasesA.length + completedCasesB.length;
        const totalPassed = passedA + passedB;
        const overallPassRate =
          totalCompleted > 0 ? (totalPassed / totalCompleted) * 100 : undefined;

        return {
          id: run.id,
          name: run.name || `Evaluation ${run.id.slice(0, 8)}`,
          status: run.status,
          promptVersionA: run.promptVersionA,
          promptVersionB: run.promptVersionB || "version_b",
          modelVersion: run.modelVersion,
          testCasesCount: Math.max(casesA.length, casesB.length), // Unique test cases
          passRate: overallPassRate ? Math.round(overallPassRate) : undefined,
          avgScoreA: avgScoreA ? Math.round(avgScoreA * 10) / 10 : undefined,
          avgScoreB: avgScoreB ? Math.round(avgScoreB * 10) / 10 : undefined,
          winner,
          createdAt: run.createdAt,
          completedAt: run.completedAt,
        };
      })
    );

    return NextResponse.json({
      evaluations: transformedResults,
      total: transformedResults.length,
      hasMore: results.length === limit,
    });
  } catch (error) {
    console.error("Error fetching evaluations:", error);
    return NextResponse.json(
      { error: "Failed to fetch evaluations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, promptVersionA, promptVersionB, modelVersion, testCases } =
      body;

    // Validate input
    if (!name || !promptVersionA || !promptVersionB) {
      return NextResponse.json(
        {
          error:
            "Missing required fields: name, promptVersionA, promptVersionB",
        },
        { status: 400 }
      );
    }

    if (!testCases || !Array.isArray(testCases) || testCases.length === 0) {
      return NextResponse.json(
        { error: "At least one test case is required" },
        { status: 400 }
      );
    }

    // Validate test case structure
    for (const testCase of testCases) {
      if (!testCase.name || !testCase.input) {
        return NextResponse.json(
          { error: "Each test case must have a name and input" },
          { status: 400 }
        );
      }
    }

    // Create evaluation run record
    const evalRunId = `eval-${Date.now()}`;

    await db.insert(evalRuns).values({
      id: evalRunId,
      name,
      status: "PENDING",
      promptVersionA,
      promptVersionB,
      modelVersion: modelVersion || "grok-1.0",
      createdAt: new Date(),
    });

    // Trigger Inngest evaluation workflow
    await inngest.send({
      name: "evaluation.run.requested",
      data: {
        evalRunId,
        promptVersionA,
        promptVersionB,
        modelVersion,
        testCases,
      },
    });

    return NextResponse.json({
      success: true,
      evalRunId,
      message: "Evaluation created and queued",
    });
  } catch (error) {
    console.error("Error creating evaluation:", error);
    return NextResponse.json(
      { error: "Failed to create evaluation" },
      { status: 500 }
    );
  }
}
