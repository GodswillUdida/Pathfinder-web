# Instructor workspace — frontend/backend audit

Audit date: 2026-12-14

## Repositories and refs inspected

- Frontend: `GodswillUdida/Pathfinder-web`, `feat/frontend-redesign`, commit `922a26cc763ab9bf4c6e6ac1497672c6b702e6c2`.
- Backend reference: `GodswillUdida/Path_BE_REAL`, `feat/intake-student-profile`, commit `939b79c54c98d11b44c03d28dd421dca6f258a5e`.
- Backend `develop` is at `22aeb9c3865c012406c440a56ae80d4b7f25bbb0` and does not contain all the newer cohort, session, attendance and announcement modules. Do not treat it as the latest contract for this work.

## Frontend findings

- `/instructor` is the only instructor route. It renders the shared `StaffDashboard`.
- `StaffDashboard` calls `GET /instructor/dashboard/summary`, but no such route is mounted by the inspected backend.
- Instructor navigation entries for courses, learners, live sessions, Q&A and settings are marked as not ready.
- The instructor shell is already protected by `ShellGate` and the workspace-to-role mapping. Instructors get the instructor workspace; admins and superadmins can also open it while retaining their admin privileges.
- A separate instructor overview has been introduced in this feature branch. It avoids unsupported summary calls and fabricated metrics.

## Backend capabilities confirmed on the inspected feature branch

| Capability | API surface | Instructor access |
|---|---|---|
| Course read | `GET /api/v1/courses`, `GET /api/v1/courses/:id` | Public/published catalogue reads; not an assigned-course listing |
| Course create | `POST /api/v1/courses/:programId` | Allowed for instructor; program ID required by controller |
| Course update/delete | `PATCH/DELETE /api/v1/courses/:id` | Service checks `Course.instructorId` ownership |
| Course publish lifecycle | `POST /:id/publish`, `unpublish`, `archive` | Staff route; service checks ownership for instructors |
| Course analytics | `GET /api/v1/courses/:id/analytics` | Service checks course ownership |
| Curriculum | `/api/v1/modules`, `/api/v1/topics` | Instructor role allowed for create/update/delete; reads are public |
| Cohort administration | `/api/v1/admin/cohorts` | Restricted to admin/superadmin; instructor assignment is managed by admin |
| Live sessions | `/api/v1/admin/live-sessions` | Instructor role accepted; create/update/transition enforce cohort management |
| Attendance | `/api/v1/admin/attendance` | Instructor role accepted; session ownership/assigned cohort is checked in service |
| Announcements | `/api/v1/admin/announcements` | Instructor role accepted; list and writes are scoped to assigned cohorts |
| Chat | `/api/v1/chat`, `/api/v1/admin/chat` | Authenticated room messaging; instructor can create rooms subject to service permissions |
| Community discovery | `GET /api/v1/community/me` | Returns active student cohort memberships, not instructor assignments |

## Blocking backend contract gaps

1. **Assigned courses list:** no authenticated endpoint returns courses where `Course.instructorId = currentUser.id`, including drafts and pagination.
2. **Assigned cohorts list:** no endpoint returns `CohortInstructor` assignments for the current instructor. Admin cohort list and instructor assignment management are admin-only.
3. **Instructor dashboard summary:** `/instructor/dashboard/summary` is not mounted.
4. **Instructor live-session list:** current service accepts instructor listing without `cohortId`; repository query then has no instructor/host filter. Do not call this unfiltered route from the frontend. Backend should add a current-instructor scope or require a cohort filter.
5. **Learner roster/progress:** course analytics exists for owned courses, and attendance roster is session-scoped, but there is no general assigned-course learner roster endpoint.
6. **Q&A/reviews:** no questions, review or instructor rating modules/routes were found. Do not expose those as functioning features.
7. **Instructor profile/settings:** no dedicated instructor profile management contract was identified.

## Security and implementation rules

- Treat backend authorization as the security boundary. Hiding a link is not authorization.
- Never use the public course catalogue as a substitute for an assigned-course query. It omits drafts and is not a complete ownership listing.
- Never call the instructor live-session list without a safe instructor scope; current behavior can return unfiltered sessions.
- Do not expose cohort CRUD, offer/pricing changes, enrollment grants, payment operations, role administration or platform settings in the instructor workspace.
- Keep admin and instructor workspace permissions separate even when an admin switches into the instructor workspace.

## Frontend implementation sequence

1. Establish the instructor shell and overview without fake metrics.
2. Add assigned-course and assigned-cohort pages after backend provides scoped list endpoints.
3. Integrate curriculum editing and course analytics against owned course IDs.
4. Integrate sessions and attendance only after safe instructor-scoped session discovery is available.
5. Add cohort announcements and chat once the instructor cohort assignment list and room discovery contracts are exposed.
6. Keep Q&A/reviews out of navigation until the backend supports them.
