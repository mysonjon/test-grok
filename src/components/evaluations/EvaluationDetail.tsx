"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendingUp, CheckCircle, XCircle, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

interface EvaluationDetailProps {
  evaluationId: string;
}

interface TestCaseResult {
  id: string;
  name: string;
  type: "scoring" | "outreach" | "meeting";
  expectedScore: number;
  actualScoreA: number;
  actualScoreB: number;
  passedA: boolean;
  passedB: boolean;
  winner: "A" | "B" | "TIE";
}

interface EvaluationResults {
  id: string;
  name: string;
  status: "COMPLETED" | "RUNNING" | "FAILED";
  promptVersionA: string;
  promptVersionB: string;
  modelVersion: string;
  overallWinner: "A" | "B" | "TIE";
  metricsA: {
    passRate: number;
    avgScore: number;
    accuracy: number;
  };
  metricsB: {
    passRate: number;
    avgScore: number;
    accuracy: number;
  };
  testCases: TestCaseResult[];
  createdAt: string;
  completedAt?: string;
}

export function EvaluationDetail({ evaluationId }: EvaluationDetailProps) {
  const [evaluation, setEvaluation] = useState<EvaluationResults | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvaluation = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/evaluations/${evaluationId}`);
        if (!response.ok) throw new Error("Failed to fetch evaluation");

        const data = await response.json();
        setEvaluation(data);
      } catch (error) {
        console.error("Error fetching evaluation:", error);
        setEvaluation(null);
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluation();
  }, [evaluationId]);

  if (loading) {
    return (
      <div className="text-center py-8">Loading evaluation details...</div>
    );
  }

  if (!evaluation) {
    return <div className="text-center py-8">Evaluation not found</div>;
  }

  const winnerA = evaluation.testCases.filter((tc) => tc.winner === "A").length;
  const winnerB = evaluation.testCases.filter((tc) => tc.winner === "B").length;
  const ties = evaluation.testCases.filter((tc) => tc.winner === "TIE").length;

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Overall Winner
            </CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Version {evaluation.overallWinner}
            </div>
            <p className="text-xs text-muted-foreground">
              {evaluation.promptVersionA.includes(
                evaluation.overallWinner.toLowerCase()
              )
                ? evaluation.promptVersionA
                : evaluation.promptVersionB}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Test Cases</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {evaluation.testCases.length}
            </div>
            <p className="text-xs text-muted-foreground">
              A:{winnerA} B:{winnerB} Tie:{ties}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accuracy Diff</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              +
              {(
                evaluation.metricsA.accuracy - evaluation.metricsB.accuracy
              ).toFixed(1)}
              %
            </div>
            <p className="text-xs text-muted-foreground">
              Version A improvement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Runtime</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15m</div>
            <p className="text-xs text-muted-foreground">
              Completed successfully
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Results */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="test-cases">Test Cases</TabsTrigger>
          <TabsTrigger value="prompts">Prompts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Version A Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge variant="outline">A</Badge>
                  {evaluation.promptVersionA}
                  {evaluation.overallWinner === "A" && (
                    <Trophy className="h-4 w-4 text-yellow-500" />
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Pass Rate</span>
                    <span>{evaluation.metricsA.passRate}%</span>
                  </div>
                  <Progress value={evaluation.metricsA.passRate} />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Avg Score</span>
                    <span>{evaluation.metricsA.avgScore}</span>
                  </div>
                  <Progress value={evaluation.metricsA.avgScore} />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Accuracy</span>
                    <span>{evaluation.metricsA.accuracy}%</span>
                  </div>
                  <Progress value={evaluation.metricsA.accuracy} />
                </div>
              </CardContent>
            </Card>

            {/* Version B Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge variant="outline">B</Badge>
                  {evaluation.promptVersionB}
                  {evaluation.overallWinner === "B" && (
                    <Trophy className="h-4 w-4 text-yellow-500" />
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Pass Rate</span>
                    <span>{evaluation.metricsB.passRate}%</span>
                  </div>
                  <Progress value={evaluation.metricsB.passRate} />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Avg Score</span>
                    <span>{evaluation.metricsB.avgScore}</span>
                  </div>
                  <Progress value={evaluation.metricsB.avgScore} />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Accuracy</span>
                    <span>{evaluation.metricsB.accuracy}%</span>
                  </div>
                  <Progress value={evaluation.metricsB.accuracy} />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="test-cases">
          <Card>
            <CardHeader>
              <CardTitle>Test Case Results</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Test Case</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Expected</TableHead>
                    <TableHead>Version A</TableHead>
                    <TableHead>Version B</TableHead>
                    <TableHead>Winner</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {evaluation.testCases.map((testCase) => (
                    <TableRow key={testCase.id}>
                      <TableCell className="font-medium">
                        {testCase.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{testCase.type}</Badge>
                      </TableCell>
                      <TableCell>{testCase.expectedScore}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{testCase.actualScoreA}</span>
                          {testCase.passedA ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{testCase.actualScoreB}</span>
                          {testCase.passedB ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            testCase.winner === "A"
                              ? "default"
                              : testCase.winner === "B"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {testCase.winner === "TIE"
                            ? "Tie"
                            : `Version ${testCase.winner}`}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prompts">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>
                  <Badge variant="outline" className="mr-2">
                    A
                  </Badge>
                  {evaluation.promptVersionA}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm bg-muted p-4 rounded whitespace-pre-wrap">
                  {`You are an expert sales development representative analyzing lead quality.

Analyze the provided lead information and assign a qualification score from 0-100.

Consider these factors:
- Job title seniority and decision-making authority
- Company size and industry relevance
- Technology adoption indicators
- Contact information completeness

Provide detailed reasoning for your score.`}
                </pre>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <Badge variant="outline" className="mr-2">
                    B
                  </Badge>
                  {evaluation.promptVersionB}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm bg-muted p-4 rounded whitespace-pre-wrap">
                  {`Evaluate this sales lead and provide a score from 0-100.

Look at:
- Job title
- Company info
- Contact details

Give your reasoning.`}
                </pre>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
