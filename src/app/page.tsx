import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Users, TrendingUp, Mail, Calendar } from "lucide-react";
import { DashboardStats } from "@/components/dashboard/DashboardStats";

export default function Home() {
  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">
          Welcome to Grok SDR System
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          AI-powered Sales Development Representative system that uses Grok to
          score leads, generate personalized outreach, and coordinate meetings
          automatically.
        </p>
        <div className="flex gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/leads">
              <Users className="h-4 w-4 mr-2" />
              View Leads
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Real-time Stats */}
      <DashboardStats />

      {/* Features Overview */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              AI Lead Scoring
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Grok analyzes lead data to provide accurate scores and
              qualification status based on your configurable criteria.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Personalized Outreach
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Generate compelling, personalized emails that reference specific
              company information and maintain professional tone.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Meeting Coordination
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Automatically propose meeting slots that respect business hours
              and optimize for executive availability.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Getting Started */}
      <Card>
        <CardHeader>
          <CardTitle>Getting Started</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="font-semibold mb-2">1. Manage Your Leads</h3>
              <p className="text-sm text-muted-foreground mb-3">
                View and manage your sales leads with the pre-loaded sample data
                or add new leads manually.
              </p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/leads">View Leads</Link>
              </Button>
            </div>

            <div>
              <h3 className="font-semibold mb-2">2. Score & Qualify</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Let Grok analyze and score your leads to identify the best
                prospects.
              </p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/leads">View Leads</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
