import { NextRequest, NextResponse } from "next/server";
import { db, evalRuns, evalCases } from "@/lib/db";
import { eq } from "drizzle-orm";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: evalId } = await params;

    // Fetch evaluation run
    const evalRun = await db
      .select()
      .from(evalRuns)
      .where(eq(evalRuns.id, evalId))
      .limit(1);

    if (evalRun.length === 0) {
      return NextResponse.json(
        { error: "Evaluation not found" },
        { status: 404 }
      );
    }

    const run = evalRun[0];

    // Fetch evaluation cases for this run
    const cases = await db
      .select()
      .from(evalCases)
      .where(eq(evalCases.evalRunId, evalId));

    // Separate cases by variant and calculate metrics
    const casesA = cases.filter((c) => c.variant === "A");
    const casesB = cases.filter((c) => c.variant === "B");

    // Calculate metrics for variant A
    const completedCasesA = casesA.filter((c) => c.status === "SUCCEEDED");
    const avgScoreA =
      completedCasesA.length > 0
        ? completedCasesA.reduce((sum, c) => {
            const scores = c.scores as any;
            // Use overall_quality as the main score (0-1 scale, convert to 0-100)
            return sum + (scores?.overall_quality || 0) * 100;
          }, 0) / completedCasesA.length
        : 0;

    const passedA = completedCasesA.filter((c) => {
      const scores = c.scores as any;
      const expected = c.expected as any;
      const actualScore = (scores?.overall_quality || 0) * 100;
      const threshold = expected?.score_threshold || expected?.score || 70;
      return actualScore >= threshold;
    }).length;

    const passRateA =
      completedCasesA.length > 0 ? (passedA / completedCasesA.length) * 100 : 0;

    // Calculate metrics for variant B
    const completedCasesB = casesB.filter((c) => c.status === "SUCCEEDED");
    const avgScoreB =
      completedCasesB.length > 0
        ? completedCasesB.reduce((sum, c) => {
            const scores = c.scores as any;
            // Use overall_quality as the main score (0-1 scale, convert to 0-100)
            return sum + (scores?.overall_quality || 0) * 100;
          }, 0) / completedCasesB.length
        : 0;

    const passedB = completedCasesB.filter((c) => {
      const scores = c.scores as any;
      const expected = c.expected as any;
      const actualScore = (scores?.overall_quality || 0) * 100;
      const threshold = expected?.score_threshold || expected?.score || 70;
      return actualScore >= threshold;
    }).length;

    const passRateB =
      completedCasesB.length > 0 ? (passedB / completedCasesB.length) * 100 : 0;

    // Determine overall winner
    let overallWinner: "A" | "B" | "TIE" = "TIE";
    if (avgScoreA !== avgScoreB) {
      if (Math.abs(avgScoreA - avgScoreB) < 2) {
        overallWinner = "TIE";
      } else {
        overallWinner = avgScoreA > avgScoreB ? "A" : "B";
      }
    }

    // Group cases by caseKey for comparison
    const caseKeys = [...new Set(cases.map((c) => c.caseKey))];
    const comparedTestCases = caseKeys.map((caseKey) => {
      const caseA = casesA.find((c) => c.caseKey === caseKey);
      const caseB = casesB.find((c) => c.caseKey === caseKey);

      const scoresA = caseA?.scores as any;
      const scoresB = caseB?.scores as any;
      const expected = (caseA?.expected || caseB?.expected) as any;

      // Convert overall_quality (0-1) to score (0-100)
      const scoreA = (scoresA?.overall_quality || 0) * 100;
      const scoreB = (scoresB?.overall_quality || 0) * 100;
      const expectedScore = expected?.score || expected?.score_threshold || 70;

      const passedA = scoreA >= expectedScore;
      const passedB = scoreB >= expectedScore;

      let winner: "A" | "B" | "TIE" = "TIE";
      if (Math.abs(scoreA - scoreB) >= 2) {
        winner = scoreA > scoreB ? "A" : "B";
      }

      return {
        id: caseKey,
        name: caseKey,
        type: "scoring" as const,
        expectedScore,
        actualScoreA: Math.round(scoreA * 10) / 10, // Round to 1 decimal
        actualScoreB: Math.round(scoreB * 10) / 10, // Round to 1 decimal
        passedA,
        passedB,
        winner,
      };
    });

    // Transform to match UI expectations
    const result = {
      id: run.id,
      name: run.name || `Evaluation ${run.id.slice(0, 8)}`,
      status: run.status,
      promptVersionA: run.promptVersionA,
      promptVersionB: run.promptVersionB || "version_b",
      modelVersion: run.modelVersion,
      overallWinner,
      metricsA: {
        passRate: Math.round(passRateA),
        avgScore: Math.round(avgScoreA * 10) / 10,
        accuracy: Math.round(passRateA), // Using pass rate as accuracy metric
      },
      metricsB: {
        passRate: Math.round(passRateB),
        avgScore: Math.round(avgScoreB * 10) / 10,
        accuracy: Math.round(passRateB), // Using pass rate as accuracy metric
      },
      testCases: comparedTestCases,
      createdAt: run.createdAt,
      completedAt: run.completedAt,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching evaluation details:", error);
    return NextResponse.json(
      { error: "Failed to fetch evaluation details" },
      { status: 500 }
    );
  }
}
