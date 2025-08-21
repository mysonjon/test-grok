"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Clock,
  Mail,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Star,
} from "lucide-react";

interface TimelineItem {
  id: string;
  type:
    | "SCORE_GENERATED"
    | "EMAIL_SENT"
    | "MEETING_PROPOSED"
    | "OUTREACH_DRAFTED"
    | "OUTREACH_REJECTED"
    | "STAGE_CHANGED";
  content: string;
  createdAt: string;
  createdBy: string;
  metadata?: {
    score?: number;
    stage?: string;
    fromStage?: string;
    toStage?: string;
  };
}

interface ActivityTimelineProps {
  leadId: string;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case "SCORE_GENERATED":
      return <Star className="h-4 w-4" />;
    case "EMAIL_SENT":
      return <Mail className="h-4 w-4" />;
    case "MEETING_PROPOSED":
      return <Calendar className="h-4 w-4" />;
    case "OUTREACH_DRAFTED":
      return <CheckCircle className="h-4 w-4" />;
    case "OUTREACH_REJECTED":
      return <XCircle className="h-4 w-4" />;
    case "STAGE_CHANGED":
      return <AlertCircle className="h-4 w-4" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
};

const getActivityColor = (type: string) => {
  switch (type) {
    case "SCORE_GENERATED":
      return "bg-blue-500";
    case "EMAIL_SENT":
      return "bg-green-500";
    case "MEETING_PROPOSED":
      return "bg-purple-500";
    case "OUTREACH_DRAFTED":
      return "bg-yellow-500";
    case "OUTREACH_REJECTED":
      return "bg-red-500";
    case "STAGE_CHANGED":
      return "bg-gray-500";
    default:
      return "bg-gray-400";
  }
};

const formatActivityType = (type: string) => {
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
};

export function ActivityTimeline({ leadId }: ActivityTimelineProps) {
  const [activities, setActivities] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [leadId]);

  const fetchActivities = async () => {
    try {
      const response = await fetch(`/api/leads/${leadId}/activities`);
      if (response.ok) {
        const data = await response.json();
        setActivities(data.activities || []);
      }
    } catch (error) {
      console.error("Error fetching activities:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Activity Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-8 h-8 bg-gray-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No activities yet</p>
            <p className="text-sm">
              Activity will appear here as the lead progresses
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, index) => (
              <div key={activity.id} className="flex gap-4">
                {/* Timeline indicator */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full ${getActivityColor(
                      activity.type
                    )} flex items-center justify-center text-white`}
                  >
                    {getActivityIcon(activity.type)}
                  </div>
                  {index < activities.length - 1 && (
                    <div className="w-px h-8 bg-gray-200 mt-2" />
                  )}
                </div>

                {/* Activity content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-xs">
                          {formatActivityType(activity.type)}
                        </Badge>
                        {activity.metadata?.score && (
                          <Badge variant="secondary" className="text-xs">
                            Score: {activity.metadata.score}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-900 mb-1">
                        {activity.content}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>{activity.createdBy}</span>
                        <span>•</span>
                        <span>
                          {new Date(activity.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
