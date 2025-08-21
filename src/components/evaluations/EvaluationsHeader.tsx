"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, CheckCircle, XCircle, Clock } from "lucide-react";
import { useState, useEffect } from "react";

interface EvalStats {
  totalRuns: number;
  passRate: number;
  avgScore: number;
  runningTests: number;
}

export function EvaluationsHeader() {
  const [stats, setStats] = useState<EvalStats>({
    totalRuns: 0,
    passRate: 0,
    avgScore: 0,
    runningTests: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("/api/evaluations");
        if (!response.ok) throw new Error("Failed to fetch evaluations");

        const data = await response.json();
        const evaluations = data.evaluations;

        // Calculate aggregate stats
        const totalRuns = evaluations.length;
        const runningTests = evaluations.filter(
          (e: any) => e.status === "RUNNING" || e.status === "PENDING"
        ).length;

        const completedEvals = evaluations.filter(
          (e: any) => e.status === "COMPLETED" && e.passRate !== undefined
        );
        const avgPassRate =
          completedEvals.length > 0
            ? completedEvals.reduce(
                (sum: number, e: any) => sum + e.passRate,
                0
              ) / completedEvals.length
            : 0;

        const evalsWithScores = evaluations.filter(
          (e: any) => e.avgScoreA !== undefined || e.avgScoreB !== undefined
        );
        const avgScore =
          evalsWithScores.length > 0
            ? evalsWithScores.reduce((sum: number, e: any) => {
                const scoreA = e.avgScoreA || 0;
                const scoreB = e.avgScoreB || 0;
                return sum + (scoreA + scoreB) / 2;
              }, 0) / evalsWithScores.length
            : 0;

        setStats({
          totalRuns,
          passRate: Math.round(avgPassRate),
          avgScore: Math.round(avgScore * 10) / 10,
          runningTests,
        });
      } catch (error) {
        console.error("Error fetching evaluation stats:", error);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Runs</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalRuns}</div>
          <p className="text-xs text-muted-foreground">Evaluation executions</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.passRate}%</div>
          <p className="text-xs text-muted-foreground">
            <Badge
              variant={stats.passRate >= 80 ? "default" : "destructive"}
              className="mr-1"
            >
              {stats.passRate >= 80 ? "Good" : "Needs Work"}
            </Badge>
            success threshold
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.avgScore}</div>
          <p className="text-xs text-muted-foreground">Across all test cases</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Running</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.runningTests}</div>
          <p className="text-xs text-muted-foreground">Active evaluations</p>
        </CardContent>
      </Card>
    </div>
  );
}
