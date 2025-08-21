import { Suspense } from "react";
import { LeadsList } from "@/components/leads/LeadsList";
import { LeadsHeader } from "@/components/leads/LeadsHeader";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";

export default function LeadsPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <LeadsHeader />

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Leads</h1>
          <p className="text-muted-foreground">
            Manage your sales leads and track their progress through the
            pipeline
          </p>
        </div>

        <div className="flex gap-2">
          <Button asChild>
            <Link href="/leads/new">
              <Plus className="h-4 w-4 mr-2" />
              Add Lead
            </Link>
          </Button>
        </div>
      </div>

      <Suspense fallback={<div>Loading leads...</div>}>
        <LeadsList />
      </Suspense>
    </div>
  );
}
