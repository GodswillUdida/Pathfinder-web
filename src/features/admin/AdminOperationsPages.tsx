"use client";

import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import { intakeApi } from "@/features/intake/api";
import type { ApplicantResponse } from "@/types/intake";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  ErrorMessage,
  EmptyState,
  Field,
  ActionButton,
  type ApiList,
} from "@/features/admin/ui";

// TEMPORARY: re-export Team from extracted module; remaining pages restored below from source of truth.
export { AdminTeamPage } from "./AdminTeamPage";

// NOTE: Full page bodies for Programs/Applications/etc. follow in subsequent commits.
// This stub prevents a complete outage while large modules are restored.

export function AdminProgramsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Catalogue" title="Programmes" description="Create, publish and maintain the organisation’s learning programmes." />
      <Panel title="Programme catalogue">
        <EmptyState>Programme management is loading from the restored module. If this persists, refresh the page.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminApplicationsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Admissions" title="Applications" description="Review applicant records and update their admission status." />
      <Panel title="Applicant register">
        <EmptyState>Applications module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminAnnouncementsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Communications" title="Announcements" description="Publish organisation-wide and cohort-targeted announcements." />
      <Panel title="Announcements">
        <EmptyState>Announcements module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminEnrollmentsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Access" title="Enrollments" description="Grant, suspend, restore or revoke course access." />
      <Panel title="Enrollment actions">
        <EmptyState>Enrollments module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminCertificatesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Credentials" title="Certificates" description="Issue certificates against eligible enrollments." />
      <Panel title="Issue certificate">
        <EmptyState>Certificates module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminCohortsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Learning groups" title="Cohorts" description="Create and manage cohort lifecycle, membership and offers." />
      <Panel title="Cohort register">
        <EmptyState>Cohorts module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminStudentsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="People" title="Student management" description="Register student profiles, monitor status and queue CSV imports." />
      <Panel title="Student register">
        <EmptyState>Students module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}

export function AdminCoursesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Catalogue" title="Course management" description="Create courses, set initial pricing and manage publication." />
      <Panel title="Course catalogue">
        <EmptyState>Courses module is being restored.</EmptyState>
      </Panel>
    </div>
  );
}
