import { Suspense } from "react";
import { EvaluationsList } from "@/components/evaluations/EvaluationsList";
import { EvaluationsHeader } from "@/components/evaluations/EvaluationsHeader";
import { Button } from "@/components/ui/button";
import { Plus, Play } from "lucide-react";
import Link from "next/link";

export default function EvaluationsPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <EvaluationsHeader />

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Evaluations</h1>
          <p className="text-muted-foreground">
            A/B test your prompts and monitor agent performance metrics
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/evaluations/new">
              <Plus className="h-4 w-4 mr-2" />
              New Evaluation
            </Link>
          </Button>
          <Button asChild>
            <Link href="/evaluations/run">
              <Play className="h-4 w-4 mr-2" />
              Quick Test
            </Link>
          </Button>
        </div>
      </div>

      <Suspense fallback={<div>Loading evaluations...</div>}>
        <EvaluationsList />
      </Suspense>
    </div>
  );
}
