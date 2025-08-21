"use client";

import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Play, Eye, Copy, Download } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface EvaluationRun {
  id: string;
  name: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  promptVersionA: string;
  promptVersionB: string;
  modelVersion: string;
  testCasesCount: number;
  passRate?: number;
  avgScoreA?: number;
  avgScoreB?: number;
  winner?: "A" | "B" | "TIE";
  createdAt: string;
  completedAt?: string;
}

const STATUS_COLORS = {
  PENDING: "bg-gray-100 text-gray-800",
  RUNNING: "bg-blue-100 text-blue-800",
  COMPLETED: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
};

const WINNER_COLORS = {
  A: "bg-blue-100 text-blue-800",
  B: "bg-purple-100 text-purple-800",
  TIE: "bg-yellow-100 text-yellow-800",
};

export function EvaluationsList() {
  const [evaluations, setEvaluations] = useState<EvaluationRun[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvaluations = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/evaluations");
      if (!response.ok) throw new Error("Failed to fetch evaluations");

      const data = await response.json();
      setEvaluations(data.evaluations);
    } catch (error) {
      console.error("Error fetching evaluations:", error);
      // Fallback to empty array or show error state
      setEvaluations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvaluations();
  }, []);

  const handleRerunEvaluation = async (evalId: string) => {
    console.log("Rerunning evaluation:", evalId);
    // Feature available for future enhancement
  };

  const handleCloneEvaluation = async (evalId: string) => {
    console.log("Cloning evaluation:", evalId);
    // Feature available for future enhancement
  };

  if (loading) {
    return <div className="text-center py-8">Loading evaluations...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Evaluation</TableHead>
              <TableHead>Prompt Versions</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Results</TableHead>
              <TableHead>Winner</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {evaluations.map((evaluation) => (
              <TableRow key={evaluation.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{evaluation.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {evaluation.testCasesCount} test cases •{" "}
                      {evaluation.modelVersion}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="space-y-1">
                    <div className="text-sm">
                      <Badge variant="outline" className="mr-1">
                        A
                      </Badge>
                      {evaluation.promptVersionA}
                    </div>
                    <div className="text-sm">
                      <Badge variant="outline" className="mr-1">
                        B
                      </Badge>
                      {evaluation.promptVersionB}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <Badge className={cn(STATUS_COLORS[evaluation.status])}>
                    {evaluation.status}
                  </Badge>
                </TableCell>

                <TableCell>
                  {evaluation.status === "COMPLETED" ? (
                    <div className="space-y-1">
                      <div className="text-sm">
                        Pass Rate:{" "}
                        <span className="font-medium">
                          {evaluation.passRate}%
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        A: {evaluation.avgScoreA} | B: {evaluation.avgScoreB}
                      </div>
                    </div>
                  ) : evaluation.status === "RUNNING" ? (
                    <div className="text-sm text-muted-foreground">
                      In progress...
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">
                      Pending execution
                    </div>
                  )}
                </TableCell>

                <TableCell>
                  {evaluation.winner && (
                    <Badge className={cn(WINNER_COLORS[evaluation.winner])}>
                      {evaluation.winner === "TIE"
                        ? "Tie"
                        : `Version ${evaluation.winner}`}
                    </Badge>
                  )}
                </TableCell>

                <TableCell>
                  <div className="text-sm">
                    {new Date(evaluation.createdAt).toLocaleDateString()}
                  </div>
                  {evaluation.completedAt && (
                    <div className="text-xs text-muted-foreground">
                      Completed{" "}
                      {new Date(evaluation.completedAt).toLocaleTimeString()}
                    </div>
                  )}
                </TableCell>

                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/evaluations/${evaluation.id}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Link>
                      </DropdownMenuItem>

                      {evaluation.status === "COMPLETED" && (
                        <>
                          <DropdownMenuItem
                            onClick={() => handleRerunEvaluation(evaluation.id)}
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Rerun Evaluation
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => handleCloneEvaluation(evaluation.id)}
                          >
                            <Copy className="h-4 w-4 mr-2" />
                            Clone Setup
                          </DropdownMenuItem>

                          <DropdownMenuItem>
                            <Download className="h-4 w-4 mr-2" />
                            Export Results
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {evaluations.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No evaluations found. Create your first A/B test to get started.
        </div>
      )}
    </div>
  );
}
