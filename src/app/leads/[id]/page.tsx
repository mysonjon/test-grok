"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ActivityTimeline } from "@/components/leads/ActivityTimeline";
import { OutreachApproval } from "@/components/leads/OutreachApproval";
import {
  ArrowLeft,
  User,
  Building,
  Mail,
  Phone,
  Star,
  Calendar,
} from "lucide-react";

interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  title: string;
  stage: string;
  score: number | null;
  createdAt: string;
  lastScoredAt: string | null;
  company: {
    id: string;
    name: string;
    industry: string;
  } | null;
}

interface Outreach {
  subject: string;
  body: string;
  cta: string;
}

const getStageColor = (stage: string) => {
  switch (stage) {
    case "NEW":
      return "bg-gray-100 text-gray-800";
    case "QUALIFIED":
      return "bg-blue-100 text-blue-800";
    case "OUTREACH_DRAFTED":
      return "bg-yellow-100 text-yellow-800";
    case "MEETING_PROPOSED":
      return "bg-purple-100 text-purple-800";
    case "WON":
      return "bg-green-100 text-green-800";
    case "LOST":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const leadId = params.id as string;

  const [lead, setLead] = useState<Lead | null>(null);
  const [outreach, setOutreach] = useState<Outreach | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeadDetails();
  }, [leadId]);

  const fetchLeadDetails = async () => {
    try {
      const response = await fetch(`/api/leads/${leadId}`);
      if (response.ok) {
        const data = await response.json();
        setLead(data.lead);

        // If lead has outreach drafted, fetch the draft
        if (data.lead.stage === "OUTREACH_DRAFTED") {
          fetchOutreachDraft();
        }
      }
    } catch (error) {
      console.error("Error fetching lead:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOutreachDraft = async () => {
    try {
      // Fetch the latest outreach interaction for this lead
      const response = await fetch(`/api/leads/${params.id}/outreach-draft`);
      if (response.ok) {
        const data = await response.json();
        if (data.outreach) {
          setOutreach({
            subject: data.outreach.subject,
            body: data.outreach.body,
            cta: data.outreach.cta,
          });
        }
      } else {
        // Fallback if no outreach found
        setOutreach({
          subject: `Quick question about ${
            lead?.company?.name || "your company"
          }'s tech stack`,
          body: `Hi ${lead?.firstName},

I noticed you're the ${lead?.title} at ${lead?.company?.name}. We're helping similar ${lead?.company?.industry} companies streamline their development workflow with our latest tools.

I'd love to show you how we helped a similar company reduce deployment time by 40% and improve their CI/CD pipeline.

Would you be open to a quick 15-minute call this week to discuss your current challenges?`,
          cta: "Let me know if Tuesday or Wednesday afternoon works better for you.",
        });
      }
    } catch (error) {
      console.error("Error fetching outreach:", error);
      // Fallback on error
      setOutreach({
        subject: `Quick question about ${
          lead?.company?.name || "your company"
        }'s tech stack`,
        body: `Hi ${lead?.firstName},

I noticed you're the ${lead?.title} at ${lead?.company?.name}. We're helping similar ${lead?.company?.industry} companies streamline their development workflow with our latest tools.

I'd love to show you how we helped a similar company reduce deployment time by 40% and improve their CI/CD pipeline.

Would you be open to a quick 15-minute call this week to discuss your current challenges?`,
        cta: "Let me know if Tuesday or Wednesday afternoon works better for you.",
      });
    }
  };

  const handleOutreachApproved = () => {
    // Refresh lead data to see updated stage
    fetchLeadDetails();
  };

  const handleOutreachRejected = () => {
    // Refresh lead data to see updated stage
    fetchLeadDetails();
    setOutreach(null);
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="h-64 bg-gray-200 rounded" />
              <div className="h-96 bg-gray-200 rounded" />
            </div>
            <div className="h-96 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Lead not found</h1>
          <Button onClick={() => router.push("/leads")} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Leads
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/leads")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Leads
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {lead.firstName} {lead.lastName}
            </h1>
            <p className="text-muted-foreground">{lead.title}</p>
          </div>
        </div>
        <Badge className={getStageColor(lead.stage)}>
          {lead.stage.replace(/_/g, " ")}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Lead Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Lead Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Mail className="h-4 w-4" />
                    Email
                  </div>
                  <div className="font-medium">{lead.email}</div>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Star className="h-4 w-4" />
                    Score
                  </div>
                  <div className="font-medium">
                    {lead.score ? `${lead.score}/100` : "Not scored"}
                  </div>
                </div>
              </div>

              {lead.company && (
                <div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Building className="h-4 w-4" />
                    Company
                  </div>
                  <div className="font-medium">{lead.company.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {lead.company.industry}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Calendar className="h-4 w-4" />
                  Created
                </div>
                <div className="font-medium">
                  {new Date(lead.createdAt).toLocaleDateString()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Outreach Approval */}
          <OutreachApproval
            leadId={leadId}
            lead={lead}
            outreach={outreach}
            onApprove={handleOutreachApproved}
            onReject={handleOutreachRejected}
          />
        </div>

        {/* Right Column - Activity Timeline */}
        <ActivityTimeline leadId={leadId} />
      </div>
    </div>
  );
}
