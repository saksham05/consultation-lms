# Consultation LMS

A lightweight Learning Management System (LMS) assessment application for students to book and manage consultations, and for consultants to manage consultations within their assigned scope.

> **Project status:** Architecture and requirements agreed; implementation not started.
> This README is the project's source of truth. Keep it updated as decisions change and as features are implemented.

## 1. Goals

- Deliver the assessment requirements using the requested Next.js, TypeScript, Supabase, PostgreSQL stack.
- Demonstrate secure authentication, authorization, ownership checks, role-based access, and maintainable API design.
- Keep the Student and Consultant experiences separate.
- Structure the system so the API implementation can be replaced independently in the future.
- Keep the solution appropriately scoped for a 48-hour assessment; avoid unnecessary complexity.

## 2. Required technology

- Next.js 15 or 16, App Router
- TypeScript
- Supabase Auth
- `@supabase/supabase-js`
- `@supabase/ssr`
- PostgreSQL (Supabase)
- pnpm workspace monorepo
- Tailwind CSS and shadcn/ui (UI implementation choice)
- Zod for request validation (planned)

Exact package versions will be pinned in package manifests when implementation begins.

## 3. Monorepo architecture

We will use a monorepo with two front-end applications and a separately deployable API application.

```text
consultation-lms/
├── apps/
│   ├── student/          # Student Next.js portal
│   ├── consultant/       # Consultant Next.js portal
│   └── api/             # REST API application
├── packages/
│   ├── ui/              # Shared UI components
│   ├── types/           # Shared API/domain contracts
│   ├── validation/      # Shared schemas
│   ├── api-client/      # Typed API client used by frontends
│   ├── config/          # Shared tooling configuration
│   └── utils/           # Common utilities
├── supabase/
│   ├── migrations/       # Version-controlled database migrations
│   ├── seed.sql         # Local seed/demo data
│   └── config.toml
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   └── DECISIONS.md
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── .env.example
└── README.md
```

### Why this structure?

- Student and Consultant portals can be developed and deployed independently.
- The API is a deployable boundary, not code coupled to a particular UI.
- A future API replacement (for example ASP.NET Core or another backend) can preserve frontend contracts and replace the API implementation.
- Shared packages contain reusable code, not app-specific state or business workflows.
- Validation and API types can be shared to reduce contract drift.

The API will use an HTTP REST interface. API endpoint implementations will be kept separate for Student and Consultant access to make their intended authorization contexts explicit. Common consultation logic will be reused in the service/domain layer rather than duplicated between endpoint groups.

## 4. Architectural layers (API)

The API follows a Controller -> Service -> Repository pattern, with framework-appropriate TypeScript naming.

| Layer | Responsibility |
|---|---|
| Controller / Route Handler | HTTP concerns: parse request, invoke service, map result/status to response |
| Service (Business) | Business rules, resource permissions, lifecycle rules, orchestration |
| Repository | Database access, query composition, persistence, mapping |
| Schema / Validation | Validate request inputs and query parameters |
| Types / Contracts | Shared request, response, and domain types |

Controllers should remain thin. Resource ownership, assignment scope, and consultation state transitions should be enforced in the service layer and backed by database security policies.

## 5. Applications

### Student portal

Students can:
- Sign up, log in, and log out.
- View their own consultations.
- Book a consultation.
- Reschedule their own consultation.
- Cancel their own consultation.
- Mark their own consultation complete or incomplete (subject to clarified assessment expectations).

### Consultant portal

Consultant users can sign in and access features based on their consultant role:
- Owner: full system access, including CRUD across all records and management capabilities.
- Admin: broad consultation visibility and visibility of assigned staff; details of write permissions to be finalized/documented.
- Manager: view and CRUD consultations assigned to them, within permitted rules.

The assessment's minimum Admin view is read-only; we may provide only the required capabilities unless there is clear value and time to implement additional write features.

## 6. User identity and role model

Supabase Auth (`auth.users`) is the identity and credential source. We **do not** create a generic application `users` table. Two application profile tables reference the same Auth UUID: `public.students` and `public.consultants`. An identity may have both profiles; we do not prohibit this at the database level.

`contact_email` in each profile is contact information, **not** the authentication email or a credential. Student self-registration may create only a student profile. Consultant provisioning and privileged role changes require a trusted administrative workflow; never trust a client-supplied role.

Consultant roles are `owner`, `admin`, and `manager`.

### Permission matrix (proposed assessment scope)

| Action | Student | Manager | Admin | Owner |
|---|---|---|---|---|
| View own consultations | Yes | If assigned as consultant | All | All |
| Book consultation | Own | No | No | No |
| Reschedule/cancel | Own, subject to status | Assigned only (future) | Read-only initially | All |
| Mark complete/incomplete | Own, subject to status | No initially | No initially | All |
| View all consultations | No | No | Yes | Yes |
| Manage consultant accounts/roles | No | No | No | Yes |
| Assign/reassign consultant | No | No | No initially | Yes |

Admin is intentionally read-only for the assessment's required global view. Manager can view assigned consultations, but consultant editing beyond the assessment is deferred. Owner is full system administrator. All checks must be enforced in the API service and database RLS, not merely UI.

## 7. Database model (proposed)

### `public.students`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | PK, FK to `auth.users.id` |
| `first_name`, `last_name` | Text | Required |
| `contact_email` | Text | Required, not auth identity |
| `is_active` | Boolean | Required, default true |
| `created_at`, `updated_at` | Timestamptz | Required, managed timestamps |

### `public.consultants`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | PK, FK to `auth.users.id` |
| `first_name`, `last_name` | Text | Required |
| `role` | Constrained text/enum | `owner`, `admin`, `manager` |
| `contact_email` | Text | Required, not auth identity |
| `is_active` | Boolean | Required, default true |
| `created_at`, `updated_at` | Timestamptz | Required, managed timestamps |

### `public.consultations`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | PK, generated UUID |
| `student_id` | UUID | Required FK to `students.id` |
| `consultant_id` | UUID | Required FK to `consultants.id`; student selects at booking |
| `reason` | Text | Required |
| `scheduled_at` | Timestamptz | Required, stored as UTC instant |
| `status` | Constrained text/enum | `scheduled`, `completed`, `cancelled` |
| `created_at`, `updated_at` | Timestamptz | Required, managed timestamps |

Student names are read from the student profile, not duplicated in consultations. Each consultation belongs to one student and is assigned to exactly one consultant; students are **not** permanently assigned to consultants. UUIDs are not authorization.

**Confirmed assignment policy:** Student chooses an active consultant during booking; `consultant_id` is required. Consultant availability, slot durations, and clash prevention are outside the assessment scope. Assignment changes are deferred pending a trusted owner-only workflow.

**Indexes:** `(student_id, scheduled_at)`, `(consultant_id, scheduled_at)` and optionally `(status, scheduled_at)` based on actual queries. Foreign keys, required fields, status constraints and timestamp defaults are migration-owned. Never assume an index substitutes for RLS.

### Future extension: student teams

A student may eventually grant parents, guardians or other supporters explicit, revocable access to selected progress. Possible future tables: `student_teams`, `student_team_members`, `team_member_permissions`. Do **not** implement for this assessment; relationships alone must never automatically grant access.

## 8. Consultation lifecycle and scheduling assumptions

Initial statuses:
- `scheduled`
- `completed`
- `cancelled`

A student may toggle a consultation between completed and scheduled/incomplete, if allowed by the final interpretation of the brief. Cancelled consultations are not restored through the normal reschedule operation.

Initial assumptions:
- Bookings in the past are rejected.
- Names and reason are trimmed and validated.
- Reason has a reasonable maximum length.
- Datetimes are stored as `timestamptz` in PostgreSQL; client timezone is handled deliberately.
- No global time-slot collision rule is implemented initially because the brief does not define consultant availability, duration, or a single shared resource. Preventing different students from booking the same datetime would be an invented constraint.
- Cancel is represented as a cancelled status rather than hard deletion, preserving history.
- Student selects an active consultant at booking; `consultant_id` is required.

## 9. Authentication, authorization, and security

- Supabase Auth is the authentication provider.
- Server-side session handling uses `@supabase/ssr`.
- Protected endpoints verify the authenticated session on the server.
- Student endpoints enforce student identity and consultation ownership.
- Consultant endpoints enforce consultant role and assignment scope.
- Owner/Admin access is determined from trusted profile data, never from client-supplied role claims alone.
- Database Row Level Security (RLS) will be enabled for protected tables as defense in depth.
- Use the session-scoped Supabase client for normal requests; do not expose the service-role key to browser code.
- Input validation is applied at API boundaries.
- API responses should not expose secrets or unnecessary personal data.
- UUIDs are not considered security controls.
- Security tests will cover cross-student access, consultant assignment boundaries, privileged-role escalation, and unauthenticated access.

RLS policies and server-side checks must agree. Any privileged access path that bypasses RLS must be limited, documented, and reviewed.

## 10. API conventions

Separate route groups for Student and Consultant APIs are planned. Endpoint naming and final route list will be recorded as implementation proceeds.

Initial endpoint capabilities:

- Student: list own consultations, create consultation, get own consultation, reschedule, cancel, mark complete/incomplete.
- Consultant: list consultations within role scope; get consultation details; manage assigned consultations according to role; admin/owner visibility as allowed.
- Authentication: session-based Supabase Auth.

Use appropriate HTTP methods and status codes, consistent error response shapes, and UUID route identifiers. Do not trust a submitted student ID or consultant ID without validating it against the authenticated user's permissions.

## 11. Frontend approach

- Next.js App Router for each frontend.
- Shared UI package using Tailwind/shadcn/ui.
- Shared types, schemas, and typed API client packages.
- Student and Consultant portal navigation and layouts remain application-specific.
- Server components are preferred for server-rendered data where appropriate; client components are used only when interactivity requires them.
- The frontends call the API application instead of embedding business/database logic.

## 12. Testing strategy

Priority test scenarios:

- Authentication required for protected endpoints.
- Student can access only their consultations.
- Student cannot read, update, or cancel another student's consultation.
- Student cannot self-assign a privileged role at signup.
- Student can create, reschedule, cancel, and complete/uncomplete consultations as allowed.
- Consultant Manager can only manage consultations assigned to them.
- Admin visibility matches the defined scope.
- Owner privileges work only for trusted Owner users.
- Invalid payloads and past booking times are rejected.
- Cancelled consultation lifecycle rules are respected.
- RLS prevents unauthorized access even if a route/service check is accidentally bypassed.

Testing tools and test coverage will be chosen pragmatically once the core implementation exists. Automated tests should focus first on permission boundaries and business rules.

## 13. Local development (to be completed during setup)

Prerequisites:
- Node.js version compatible with selected Next.js version
- pnpm
- Docker (for Supabase local development)
- Supabase CLI

Setup instructions, exact commands, and environment variables will be added and verified during implementation.

Environment variables will be documented in `.env.example`. Secrets must not be committed. The browser must only receive public Supabase configuration values; privileged secrets must remain server-side.

Database changes must be committed as migrations under `supabase/migrations/`. Local seed data must be safe and clearly marked as development-only.

## 14. Decisions and rationale log

| Decision | Rationale | Status |
|---|---|---|
| Separate Student, Consultant, API apps | Independent deployability and clear responsibilities | Agreed |
| Shared UI, types, validation, API client packages | Reuse and consistent contracts | Agreed |
| Supabase Auth plus `students` and `consultants` profiles | Avoid generic duplicate user identity table | Agreed |
| Same Auth UUID may have both profiles | No artificial identity exclusivity | Recommended |
| Consultation uses student/consultant UUIDs | Normalization; per-consultation assignment | Agreed |
| Student teams and permissions | Future explicit, revocable delegated access | Deferred |
| Student and Consultant API route groups | Explicit access boundaries | Agreed |
| Controller → Service → Repository | Testable, replaceable business/API layers | Agreed |
| RLS and service authorization | Defense in depth | Planned |
| Owner/Admin/Manager are distinct | Least privilege | Agreed |
| Admin global read-only for MVP | Meets brief without extra surface area | Proposed |
| Student-selected consultant at booking | Simple explicit assignment without inventing scheduling availability | Agreed |
| Cancel as status, not hard delete | Preserve history | Proposed |

## 15. Open questions / assumptions to resolve

1. **Consultant assignment:** Confirmed required `consultant_id` selected from active consultants. Owner reassignment is a future trusted administrative operation.
2. **Admin rights:** Proposed global read-only consultation access; Owner handles role and assignment changes.
3. **Completion:** Brief explicitly allows students to mark their own consultations complete/incomplete. Proposed `scheduled ↔ completed` for their own non-cancelled consultation; cancellation is terminal.
4. **Scheduling:** No duration, consultant availability or collision rules are specified. Validate future datetime but do not invent global slot exclusivity.
5. **Provisioning:** Student signup creates only a student profile. Consultant accounts are seeded or provisioned through a trusted, documented administrative mechanism; no public consultant signup.
6. **API session:** Frontends must forward a valid Supabase access token securely to the separate API; API validates user identity and checks permissions against trusted DB state. Service role secrets remain server-only.

## 16. Scope and non-goals

To keep the assessment focused, the initial version does not include:
- Course content, lessons, grading, or learning paths.
- Consultant availability calendars or time-slot inventory.
- Notifications, email reminders, or SMS.
- Payments.
- Complex staff hierarchies or delegated administration.
- Production multi-tenant isolation beyond the authorization boundaries required for this task.

These may be future extensions; they should not delay the required deliverables.

## 17. Implementation progress

| Workstream | Status |
|---|---|
| Requirements review | Completed |
| Architecture and monorepo proposal | Drafted |
| Role model | Updated; read-only Admin MVP proposed |
| Database model | Agreed: students/consultants and required consultant selection |
| API architecture | Drafted |
| Security approach | Planned |
| Repository/bootstrap | Not started |
| Supabase migrations | Initial schema and RLS drafts created; not applied or tested |
| Authentication | Not started |
| Student portal | Not started |
| Consultant portal | Not started |
| API implementation | Not started |
| Tests | Not started |
| README setup guide | To be verified during implementation |

## 18. Working principles

1. Keep this README current; decisions made in code should be reflected here.
2. Favor straightforward, maintainable code over unnecessary abstraction.
3. Never weaken security to make a feature easier.
4. Authorization must be checked server-side and reinforced by RLS.
5. Share contracts and reusable UI, but keep portal-specific behavior separate.
6. Implement required functionality first, then polish.
7. Any shortcuts taken due to the assessment time limit must be documented honestly.
8. Be prepared to explain every major technical choice during the interview.


## 17. Database migrations and implementation notes (2026-11-22)

Draft migrations (not yet executed or tested) are in `supabase/migrations/` of the accompanying starter bundle:

1. `202611220001_initial_schema.sql` — three profile/consultation tables, required consultant FK, constraints, indexes, updated-at triggers.
2. `202611220002_rls.sql` — student ownership, consultant manager assignment visibility, admin/owner global reads, active consultant directory, student booking and update policies, and a database transition guard.

**Important implementation boundary:** These drafts intentionally allow authenticated students to create/edit their own consultations through a request-scoped Supabase client. Consultant profiles and role changes cannot be written by ordinary authenticated users. The Owner's administrative write workflows (role management, reassignment) are *not yet implemented* and must not use browser-exposed elevated credentials.

**Auth/profile provisioning:** Student signup through Supabase Auth followed by idempotent creation of `students` with the authenticated UUID. Consultant accounts must be seeded or provisioned by a trusted backend/admin process, never from a client-supplied role. Handle email-confirmation flows, where the session may not exist immediately after signup.

**API access:** The separately deployed API must verify the Supabase access token and construct a user-scoped Supabase client that forwards that token to PostgREST. Use server-side checks for request validation and state transitions; database policies and triggers protect against direct database API calls. The SSR packages are for frontend session handling, not a substitute for API bearer-token validation.

**Remaining review before deployment:** test migrations on a fresh local Supabase instance; validate permissions with two students, two managers, an admin and owner; verify consultant directory data minimization; test booking with inactive consultants and inactive students; test transition and rescheduling rules; confirm whether completed consultations should be allowed to toggle back to scheduled. This is a draft, not a claim of production-ready security.

**Recommended implementation sequence:** (1) start Supabase locally, (2) apply migrations, (3) test RLS using real user JWTs, (4) implement student signup/profile creation, (5) implement consultant provisioning for local development, (6) build student APIs and tests, (7) build consultant read APIs, (8) build both portals, (9) run security and end-to-end checks, (10) document deployment and known limitations.
