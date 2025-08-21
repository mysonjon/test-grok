import { Suspense } from "react";
import { EvaluationDetail } from "@/components/evaluations/EvaluationDetail";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play, Download } from "lucide-react";
import Link from "next/link";

interface Props {
  params: { id: string };
}

export default function EvaluationDetailPage({ params }: Props) {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/evaluations">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Evaluation Details</h1>
            <p className="text-muted-foreground">
              View A/B test results and performance metrics
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <Play className="h-4 w-4 mr-2" />
            Rerun
          </Button>
        </div>
      </div>

      <Suspense fallback={<div>Loading evaluation...</div>}>
        <EvaluationDetail evaluationId={params.id} />
      </Suspense>
    </div>
  );
}
