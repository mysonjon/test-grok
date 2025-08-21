"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp, Mail, Calendar } from "lucide-react";

interface StatsData {
  totalLeads: number;
  qualifiedLeads: number;
  outreachSent: number;
  meetingsScheduled: number;
}

export function DashboardStats() {
  const [stats, setStats] = useState<StatsData>({
    totalLeads: 0,
    qualifiedLeads: 0,
    outreachSent: 0,
    meetingsScheduled: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        // Fetch leads data
        const response = await fetch("/api/leads");
        const data = await response.json();

        if (data.leads) {
          const totalLeads = data.leads.length;
          const qualifiedLeads = data.leads.filter(
            (lead: any) => lead.stage === "QUALIFIED" || lead.score > 70
          ).length;
          const outreachSent = data.leads.filter(
            (lead: any) =>
              lead.stage === "OUTREACH_DRAFTED" ||
              lead.stage === "OUTREACH_SENT"
          ).length;
          const meetingsScheduled = data.leads.filter(
            (lead: any) =>
              lead.stage === "MEETING_PROPOSED" ||
              lead.stage === "MEETING_SCHEDULED"
          ).length;

          setStats({
            totalLeads,
            qualifiedLeads,
            outreachSent,
            meetingsScheduled,
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const qualificationRate =
    stats.totalLeads > 0
      ? Math.round((stats.qualifiedLeads / stats.totalLeads) * 100)
      : 0;

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Loading...</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">--</div>
              <p className="text-xs text-muted-foreground">Loading...</p>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalLeads}</div>
          <p className="text-xs text-muted-foreground">
            Fresh sample data loaded
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Qualified</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.qualifiedLeads}</div>
          <p className="text-xs text-muted-foreground">
            {qualificationRate}% qualification rate
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Outreach Drafted
          </CardTitle>
          <Mail className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.outreachSent}</div>
          <p className="text-xs text-muted-foreground">Ready to send</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Meetings</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.meetingsScheduled}</div>
          <p className="text-xs text-muted-foreground">Scheduled/Proposed</p>
        </CardContent>
      </Card>
    </div>
  );
}
