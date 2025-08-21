"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle,
  XCircle,
  Send,
  Edit,
  Mail,
  AlertCircle,
} from "lucide-react";

interface OutreachApprovalProps {
  leadId: string;
  lead: {
    firstName: string;
    lastName: string;
    email: string;
    stage: string;
  };
  outreach?: {
    subject: string;
    body: string;
    cta: string;
  };
  onApprove: () => void;
  onReject: () => void;
}

export function OutreachApproval({
  leadId,
  lead,
  outreach,
  onApprove,
  onReject,
}: OutreachApprovalProps) {
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editedOutreach, setEditedOutreach] = useState(outreach);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/leads/${leadId}/approve-outreach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          approved: true,
          outreach: editedOutreach,
        }),
      });

      if (response.ok) {
        onApprove();
      } else {
        console.error("Failed to approve outreach");
      }
    } catch (error) {
      console.error("Error approving outreach:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/leads/${leadId}/approve-outreach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          approved: false,
        }),
      });

      if (response.ok) {
        onReject();
      } else {
        console.error("Failed to reject outreach");
      }
    } catch (error) {
      console.error("Error rejecting outreach:", error);
    } finally {
      setLoading(false);
    }
  };

  if (lead.stage !== "OUTREACH_DRAFTED") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Outreach Approval
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No outreach pending approval</p>
            <p className="text-sm">
              Current stage: <Badge variant="outline">{lead.stage}</Badge>
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!outreach) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Outreach Approval
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Loading outreach draft...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Outreach Approval
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Pending Review</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditMode(!editMode)}
            >
              <Edit className="h-4 w-4 mr-1" />
              {editMode ? "View" : "Edit"}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Recipient Info */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <span>To:</span>
          </div>
          <div className="font-medium">
            {lead.firstName} {lead.lastName} &lt;{lead.email}&gt;
          </div>
        </div>

        {/* Email Content */}
        <div className="space-y-4">
          {/* Subject */}
          <div>
            <Label htmlFor="subject">Subject</Label>
            {editMode ? (
              <Textarea
                id="subject"
                value={editedOutreach?.subject || ""}
                onChange={(e) =>
                  setEditedOutreach((prev) => ({
                    ...prev!,
                    subject: e.target.value,
                  }))
                }
                rows={2}
                className="mt-1"
              />
            ) : (
              <div className="mt-1 p-3 bg-gray-50 rounded-md font-medium">
                {outreach.subject}
              </div>
            )}
          </div>

          {/* Body */}
          <div>
            <Label htmlFor="body">Email Body</Label>
            {editMode ? (
              <Textarea
                id="body"
                value={editedOutreach?.body || ""}
                onChange={(e) =>
                  setEditedOutreach((prev) => ({
                    ...prev!,
                    body: e.target.value,
                  }))
                }
                rows={10}
                className="mt-1"
              />
            ) : (
              <div className="mt-1 p-3 bg-gray-50 rounded-md whitespace-pre-wrap">
                {outreach.body}
              </div>
            )}
          </div>

          {/* CTA */}
          <div>
            <Label htmlFor="cta">Call to Action</Label>
            {editMode ? (
              <Textarea
                id="cta"
                value={editedOutreach?.cta || ""}
                onChange={(e) =>
                  setEditedOutreach((prev) => ({
                    ...prev!,
                    cta: e.target.value,
                  }))
                }
                rows={2}
                className="mt-1"
              />
            ) : (
              <div className="mt-1 p-3 bg-gray-50 rounded-md font-medium">
                {outreach.cta}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t">
          <Button onClick={handleApprove} disabled={loading} className="flex-1">
            <CheckCircle className="h-4 w-4 mr-2" />
            {loading ? "Sending..." : "Approve & Send"}
          </Button>
          <Button
            variant="outline"
            onClick={handleReject}
            disabled={loading}
            className="flex-1"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Reject & Revise
          </Button>
        </div>

        {/* Info note */}
        <div className="text-xs text-muted-foreground bg-blue-50 p-3 rounded-md">
          <strong>Approve & Send:</strong> Will send the email and move lead to
          "Meeting Proposed" stage
          <br />
          <strong>Reject & Revise:</strong> Will move lead back to "Qualified"
          for a new outreach draft
        </div>
      </CardContent>
    </Card>
  );
}
