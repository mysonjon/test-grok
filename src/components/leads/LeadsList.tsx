"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  MoreHorizontal,
  Search,
  Filter,
  TrendingUp,
  Mail,
  Calendar,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  title: string;
  company: {
    name: string;
    industry: string;
  };
  stage:
    | "NEW"
    | "QUALIFIED"
    | "OUTREACH_DRAFTED"
    | "MEETING_PROPOSED"
    | "WON"
    | "LOST";
  score: number | null;
  lastContactedAt: string | null;
  createdAt: string;
}

const STAGE_COLORS = {
  NEW: "bg-gray-100 text-gray-800",
  QUALIFIED: "bg-green-100 text-green-800",
  OUTREACH_DRAFTED: "bg-blue-100 text-blue-800",
  MEETING_PROPOSED: "bg-purple-100 text-purple-800",
  WON: "bg-emerald-100 text-emerald-800",
  LOST: "bg-red-100 text-red-800",
};

export function LeadsList() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (stageFilter !== "all") params.set("stage", stageFilter);
      if (searchTerm) params.set("search", searchTerm);

      const response = await fetch(`/api/leads?${params}`);
      if (!response.ok) throw new Error("Failed to fetch leads");

      const data = await response.json();
      setLeads(data.leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      // Fallback to empty array or show error state
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [stageFilter]); // Refetch when stage filter changes

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchLeads();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Leads are already filtered by the API
  const filteredLeads = leads;

  const handleScoreLead = async (leadId: string) => {
    try {
      const response = await fetch(`/api/leads/${leadId}/score`, {
        method: "POST",
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Lead scoring initiated:", result);
        // Refresh leads to show updated status
        setTimeout(() => fetchLeads(), 2000); // Give agent time to complete
      } else {
        const error = await response.json();
        console.error("Failed to score lead:", error.error);
      }
    } catch (error) {
      console.error("Error scoring lead:", error);
    }
  };

  const handleGenerateOutreach = async (leadId: string) => {
    try {
      const response = await fetch(`/api/leads/${leadId}/outreach`, {
        method: "POST",
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Outreach generation initiated:", result);
        // Refresh leads to show updated status
        setTimeout(() => fetchLeads(), 3000); // Give agent time to complete
      } else {
        const error = await response.json();
        console.error("Failed to generate outreach:", error.error);
      }
    } catch (error) {
      console.error("Error generating outreach:", error);
    }
  };

  const handleCoordinateMeeting = async (leadId: string) => {
    try {
      const response = await fetch(`/api/leads/${leadId}/meeting`, {
        method: "POST",
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Meeting coordination initiated:", result);
        // Refresh leads to show updated status
        setTimeout(() => fetchLeads(), 2000); // Give agent time to complete
      } else {
        const error = await response.json();
        console.error("Failed to coordinate meeting:", error.error);
      }
    } catch (error) {
      console.error("Error coordinating meeting:", error);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading leads...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search leads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Stage: {stageFilter === "all" ? "All" : stageFilter}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setStageFilter("all")}>
              All Stages
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStageFilter("NEW")}>
              New
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStageFilter("QUALIFIED")}>
              Qualified
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setStageFilter("OUTREACH_DRAFTED")}
            >
              Outreach Drafted
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setStageFilter("MEETING_PROPOSED")}
            >
              Meeting Proposed
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStageFilter("WON")}>
              Won
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStageFilter("LOST")}>
              Lost
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Leads Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Lead</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Last Contact</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {lead.firstName} {lead.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {lead.title}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {lead.email}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <div>
                    <div className="font-medium">{lead.company.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {lead.company.industry}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <Badge className={cn(STAGE_COLORS[lead.stage])}>
                    {lead.stage.replace("_", " ")}
                  </Badge>
                </TableCell>

                <TableCell>
                  {lead.score ? (
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{lead.score}</span>
                      <div
                        className={cn(
                          "h-2 w-16 rounded-full",
                          lead.score >= 80
                            ? "bg-green-200"
                            : lead.score >= 60
                            ? "bg-yellow-200"
                            : "bg-red-200"
                        )}
                      >
                        <div
                          className={cn(
                            "h-full rounded-full",
                            lead.score >= 80
                              ? "bg-green-500"
                              : lead.score >= 60
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          )}
                          style={{ width: `${lead.score}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Not scored</span>
                  )}
                </TableCell>

                <TableCell>
                  {lead.lastContactedAt ? (
                    <span className="text-sm">
                      {new Date(lead.lastContactedAt).toLocaleDateString()}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-sm">Never</span>
                  )}
                </TableCell>

                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/leads/${lead.id}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Link>
                      </DropdownMenuItem>

                      {!lead.score && (
                        <DropdownMenuItem
                          onClick={() => handleScoreLead(lead.id)}
                        >
                          <TrendingUp className="h-4 w-4 mr-2" />
                          Score Lead
                        </DropdownMenuItem>
                      )}

                      {lead.stage === "QUALIFIED" && (
                        <DropdownMenuItem
                          onClick={() => handleGenerateOutreach(lead.id)}
                        >
                          <Mail className="h-4 w-4 mr-2" />
                          Generate Outreach
                        </DropdownMenuItem>
                      )}

                      {lead.stage === "OUTREACH_DRAFTED" && (
                        <DropdownMenuItem
                          onClick={() => handleCoordinateMeeting(lead.id)}
                        >
                          <Calendar className="h-4 w-4 mr-2" />
                          Coordinate Meeting
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredLeads.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No leads found matching your criteria.
        </div>
      )}
    </div>
  );
}
