import { QuickEvaluationForm } from "@/components/evaluations/QuickEvaluationForm";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function QuickEvaluationPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/evaluations">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Quick Evaluation</h1>
          <p className="text-muted-foreground">
            Run a quick A/B test with your existing test cases
          </p>
        </div>
      </div>

      <QuickEvaluationForm />
    </div>
  );
}
