"use client";

import { useState } from "react";
import { ClipboardCheck, ClipboardList, Megaphone, History, Users } from "lucide-react";
import { AdminTaskManager } from "@/components/admin-task-manager";
import { AdminSubmissionQueue } from "@/components/admin-submission-queue";
import { AdminUserDirectory } from "@/components/admin-user-directory";
import { AdminAuditLog } from "@/components/admin-audit-log";
import { CampaignDraftManager } from "@/components/campaign-draft-manager";

const sections = [
  { id: "tasks", label: "Task management", icon: ClipboardList, description: "Create, edit and publish tasks." },
  { id: "submissions", label: "Submission review", icon: ClipboardCheck, description: "Review evidence and decide submissions." },
  { id: "members", label: "Member management", icon: Users, description: "Inspect member activity and progress." },
  { id: "audit", label: "Audit history", icon: History, description: "Review administrator actions." },
  { id: "campaigns", label: "Campaigns", icon: Megaphone, description: "Manage advertiser campaign drafts separately." }
] as const;

type SectionId = typeof sections[number]["id"];

export function AdminWorkspaceTabs() {
  const [active, setActive] = useState<SectionId>("tasks");
  const current = sections.find(section => section.id === active)!;

  return (
    <div className="admin-workspace mt-8">
      <div className="admin-tabs" role="tablist" aria-label="Admin workspace sections">
        {sections.map(section => {
          const Icon = section.icon;
          const selected = active === section.id;
          return (
            <button
              key={section.id}
              id={`admin-tab-${section.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`admin-panel-${section.id}`}
              onClick={() => setActive(section.id)}
              className={`admin-tab ${selected ? "is-active" : ""}`}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{section.label}</span>
            </button>
          );
        })}
      </div>

      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">Workspace / {current.label}</p>
          <h2>{current.label}</h2>
          <p>{current.description}</p>
        </div>
      </div>

      <section
        id={`admin-panel-${active}`}
        role="tabpanel"
        aria-labelledby={`admin-tab-${active}`}
        tabIndex={0}
        className="admin-tab-panel"
      >
        {active === "tasks" && <AdminTaskManager />}
        {active === "submissions" && <AdminSubmissionQueue />}
        {active === "members" && <AdminUserDirectory />}
        {active === "audit" && <AdminAuditLog />}
        {active === "campaigns" && <CampaignDraftManager />}
      </section>
    </div>
  );
}
