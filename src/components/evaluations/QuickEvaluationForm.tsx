"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TestCase {
  id: string;
  name: string;
  type: "scoring" | "outreach" | "meeting";
  input: any;
  expectedOutput: any;
}

export function QuickEvaluationForm() {
  const [formData, setFormData] = useState({
    name: "",
    promptVersionA: "",
    promptVersionB: "",
  });

  const [testCases, setTestCases] = useState<TestCase[]>([
    {
      id: "case-1",
      name: "VP Engineering Test",
      type: "scoring",
      input: {
        lead: {
          firstName: "Sarah",
          lastName: "Johnson",
          title: "VP of Engineering",
          email: "sarah@techcorp.com",
        },
        company: {
          name: "TechCorp",
          industry: "Technology",
          size: "201-500",
        },
      },
      expectedOutput: {
        score: 85,
        qualified: true,
      },
    },
  ]);

  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const addTestCase = () => {
    const newCase: TestCase = {
      id: `case-${Date.now()}`,
      name: `Test Case ${testCases.length + 1}`,
      type: "scoring",
      input: {},
      expectedOutput: {},
    };
    setTestCases([...testCases, newCase]);
  };

  const removeTestCase = (id: string) => {
    setTestCases(testCases.filter((tc) => tc.id !== id));
  };

  const updateTestCase = (id: string, field: string, value: any) => {
    setTestCases(
      testCases.map((tc) => (tc.id === id ? { ...tc, [field]: value } : tc))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/evaluations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          testCases,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Evaluation created:", result);
        window.location.href = `/evaluations/${result.evalRunId}`;
      } else {
        console.error("Failed to create evaluation");
      }
    } catch (error) {
      console.error("Error creating evaluation:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Evaluation Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="name">Evaluation Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              placeholder="e.g., Lead Scoring v2.1 vs v2.0"
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* Prompt Versions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="outline">A</Badge>
              Version A
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="promptVersionA">Prompt Version A</Label>
              <Input
                id="promptVersionA"
                value={formData.promptVersionA}
                onChange={(e) =>
                  handleInputChange("promptVersionA", e.target.value)
                }
                placeholder="e.g., score_v2.1_detailed"
                required
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="outline">B</Badge>
              Version B
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="promptVersionB">Prompt Version B</Label>
              <Input
                id="promptVersionB"
                value={formData.promptVersionB}
                onChange={(e) =>
                  handleInputChange("promptVersionB", e.target.value)
                }
                placeholder="e.g., score_v2.0_baseline"
                required
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Test Cases */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Test Cases</CardTitle>
          <Button type="button" variant="outline" onClick={addTestCase}>
            <Plus className="h-4 w-4 mr-2" />
            Add Test Case
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {testCases.map((testCase, index) => (
            <div key={testCase.id} className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Test Case {index + 1}</h4>
                {testCases.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTestCase(testCase.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={testCase.name}
                    onChange={(e) =>
                      updateTestCase(testCase.id, "name", e.target.value)
                    }
                  />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select
                    value={testCase.type}
                    onValueChange={(value) =>
                      updateTestCase(testCase.id, "type", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="scoring">Lead Scoring</SelectItem>
                      <SelectItem value="outreach">Outreach</SelectItem>
                      <SelectItem value="meeting">Meeting</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Expected Score</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={testCase.expectedOutput?.score || ""}
                    onChange={(e) =>
                      updateTestCase(testCase.id, "expectedOutput", {
                        ...testCase.expectedOutput,
                        score: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <Label>Input JSON</Label>
                <Textarea
                  value={JSON.stringify(testCase.input, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value);
                      updateTestCase(testCase.id, "input", parsed);
                    } catch {
                      // Invalid JSON, ignore
                    }
                  }}
                  rows={6}
                  className="font-mono text-sm"
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex justify-end">
        <Button type="submit" disabled={loading}>
          <Play className="h-4 w-4 mr-2" />
          {loading ? "Starting Evaluation..." : "Run Evaluation"}
        </Button>
      </div>
    </form>
  );
}
