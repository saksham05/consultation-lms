# Consultation LMS

A lightweight Learning Management System (LMS) consultation-booking application developed as a technical assessment for a Senior Software Engineer position.

The project demonstrates full-stack application design, secure authentication, role-based authorization, database modelling, API design, maintainability and scalable architecture.

## 1. Project Overview

The system allows students to book and manage consultations with consultants. Consultants can view relevant consultations according to their assigned roles.

The solution consists of three independently deployable applications:

- **Student Portal:** Student authentication, dashboard, booking and consultation management.
- **Consultant Portal:** Consultant authentication and role-based consultation management.
- **REST API:** Centralised authentication, authorization, business logic, validation and database access.

The project prioritises security, clean architecture and maintainability over unnecessary feature complexity.

## 2. Technology Stack

| Layer                   | Technology                     |
| ----------------------- | ------------------------------ |
| Frontend                | Next.js 15/16, App Router      |
| Backend API             | Next.js Route Handlers         |
| Language                | TypeScript                     |
| Database                | Hosted Supabase PostgreSQL     |
| Authentication          | Supabase Auth                  |
| Database SDK            | @supabase/supabase-js          |
| Authentication SDK      | @supabase/ssr where applicable |
| Validation              | Zod                            |
| Styling                 | Tailwind CSS                   |
| Monorepo                | pnpm workspaces + Turborepo    |
| Version control         | Git + GitHub                   |
| Development environment | Windows, VS Code, PowerShell   |

Supabase runs as a hosted service. Local Supabase and Docker are not required for the current development workflow.

## 3. Architecture

The system uses an API-first architecture.

```text
Student Portal (Next.js)
          |
          | HTTPS REST
          v
     REST API (Next.js)
          ^
          | HTTPS REST
          |
Consultant Portal (Next.js)

REST API
    |
    +-- Controllers / Route Handlers
    |
    +-- Services
    |
    +-- Repositories
    |
    +-- Supabase SDK
             |
             +-- Supabase Auth
             +-- PostgreSQL
             +-- Row Level Security
```

### 3.1 Frontend responsibilities

Student and Consultant applications are responsible for:

- Rendering user interfaces.
- Collecting and validating user input.
- Calling typed REST API endpoints.
- Managing frontend state.
- Displaying loading, success and error states.
- Handling navigation and protected routes.

Frontend applications do not access Supabase directly.

They do not install or import Supabase SDK packages.

### 3.2 API responsibilities

The API application is responsible for:

- Authentication and session management.
- Authorization and resource ownership checks.
- Request validation.
- Business rules.
- Database access.
- Consistent HTTP responses.
- Error handling.
- Security enforcement.

Only the API application communicates with Supabase.

The API uses a layered design:

**Controller → Service → Repository**

Controllers handle HTTP concerns, services implement business rules and authorization, and repositories encapsulate database operations.

The API is independently deployable so that its implementation could later be replaced without requiring major changes to the frontend applications.

### 3.3 Shared packages

Shared packages will be introduced where they provide practical reuse.

Planned packages include:

- `ui`: Reusable UI components.
- `types`: Shared TypeScript contracts.
- `validation`: Reusable Zod schemas.
- `api-client`: Typed HTTP client for frontend applications.
- `config`: Shared application constants and configuration.
- `utils`: Common utility functions.

Avoid unnecessary abstractions and packages that provide little value during the assessment.

## 4. Monorepo Structure

```text
consultation-lms/
├── apps/
│   ├── student/
│   ├── consultant/
│   └── api/
├── packages/
│   ├── ui/
│   ├── types/
│   ├── validation/
│   ├── api-client/
│   ├── config/
│   └── utils/
├── supabase/
│   ├── config.toml
│   └── migrations/
├── docs/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── .gitignore
└── README.md
```

Some package directories are planned and may not yet exist.

## 5. Functional Requirements

### 5.1 Student Portal

Students can:

- Sign up.
- Log in and log out.
- View their own consultations.
- View available active consultants.
- Book a consultation with a selected consultant.
- Provide a consultation reason.
- Select a consultation date and time.
- Reschedule their consultations.
- Cancel their consultations.
- Mark consultations complete or incomplete.

Students must not access another student's consultation data.

### 5.2 Consultant Portal

Consultants authenticate through Supabase Auth and receive permissions based on their trusted consultant profile.

Supported roles:

| Role    | Responsibilities                                             |
| ------- | ------------------------------------------------------------ |
| Owner   | Full system administration, subject to implemented endpoints |
| Admin   | View consultations across the system                         |
| Manager | View and manage consultations assigned to them               |

The initial assessment prioritises consultation viewing and essential management functionality. Advanced administration and staff provisioning interfaces may be deferred.

### 5.3 Booking rules

- Students choose a consultant when booking.
- Only active consultants are available for selection.
- Only active students may create bookings.
- Consultation dates must be in the future when initially booked.
- Consultant assignment is stored per consultation.
- A student may book different consultations with different consultants.
- A consultation cannot be reassigned by the student.
- Cancelled consultations are retained for history.
- No hard deletion is required for normal cancellation.

Availability calendars, appointment durations, booking conflicts and automated consultant assignment are outside the initial scope.

## 6. Database Design

Supabase Auth owns user identity and credentials through `auth.users`.

The application does not create a duplicate generic `users` table.

### 6.1 Students

Table: `public.students`

| Column        | Description                                |
| ------------- | ------------------------------------------ |
| id            | UUID primary key referencing auth.users.id |
| first_name    | Student first name                         |
| last_name     | Student last name                          |
| contact_email | Contact email                              |
| is_active     | Account activity flag                      |
| created_at    | Creation timestamp                         |
| updated_at    | Last modification timestamp                |

Student profile identity is linked to Supabase Auth.

### 6.2 Consultants

Table: `public.consultants`

| Column        | Description                                |
| ------------- | ------------------------------------------ |
| id            | UUID primary key referencing auth.users.id |
| first_name    | Consultant first name                      |
| last_name     | Consultant last name                       |
| contact_email | Contact email                              |
| role          | owner, admin or manager                    |
| is_active     | Account activity flag                      |
| created_at    | Creation timestamp                         |
| updated_at    | Last modification timestamp                |

Consultant roles are assigned through trusted administrative provisioning, not through public signup.

The database design permits an Auth identity to have both student and consultant profiles if future requirements justify this.

### 6.3 Consultations

Table: `public.consultations`

| Column        | Description                       |
| ------------- | --------------------------------- |
| id            | UUID primary key                  |
| student_id    | Foreign key to students           |
| consultant_id | Foreign key to consultants        |
| reason        | Consultation reason               |
| scheduled_at  | Consultation date/time            |
| status        | scheduled, completed or cancelled |
| created_at    | Creation timestamp                |
| updated_at    | Last modification timestamp       |

Relationships:

- One student can have many consultations.
- One consultant can have many consultations.
- Each consultation belongs to one student.
- Each consultation has one selected consultant.

Student names are not duplicated in the consultations table.

### 6.4 Consultation lifecycle

Supported statuses:

- `scheduled`
- `completed`
- `cancelled`

Planned transitions:

```text
scheduled → completed
completed → scheduled
scheduled → cancelled
```

The `completed → scheduled` transition supports marking a consultation incomplete.

Cancelled consultations cannot be reopened through the normal student workflow.

Rescheduling requires a future appointment time and is permitted only while the consultation is scheduled.

Database constraints and triggers complement API validation.

## 7. Authentication and Authorization

### 7.1 Authentication

Supabase Auth is the authentication provider.

The Student and Consultant portals authenticate through the REST API.

The API establishes and validates authenticated sessions using secure cookie handling.

Planned session controls:

- HttpOnly cookies.
- Secure cookies in production.
- Appropriate SameSite configuration.
- Session expiration and refresh.
- Logout and session invalidation.
- CSRF protection for cookie-authenticated mutations.
- Explicit CORS configuration where required.

A same-origin proxy or compatible deployment arrangement is preferred to simplify secure browser-to-API communication.

### 7.2 Authorization

Authorization is enforced by the API and PostgreSQL RLS.

- Students can access only their own consultations.
- Managers can access consultations assigned to them.
- Admins can view consultations across the system.
- Owners have broader privileged access through explicitly implemented endpoints.
- Inactive accounts are restricted.
- Roles are loaded from trusted database records.

Client-supplied role values are never trusted.

UUIDs are used as resource identifiers, but UUIDs are not a substitute for authorization.

### 7.3 Supabase access

Only the API application uses Supabase SDKs.

The frontend applications do not require Supabase credentials.

Supabase publishable keys are not privileged secrets, but service-role or secret keys must never be exposed to the browser.

Normal authenticated database operations should execute using the authenticated user's context so that RLS applies.

Privileged database operations require narrowly scoped, trusted server-side handling.

### 7.4 Row Level Security

RLS is enabled on:

- `students`
- `consultants`
- `consultations`

Database policies must enforce resource ownership and role-based access.

Explicit PostgreSQL grants are required because automatic API access to new tables is disabled.

RLS policies must be tested using authenticated user identities, not only elevated SQL Editor queries.

## 8. Supabase Configuration

The project uses hosted Supabase directly.

Recommended project settings:

| Setting                                      | Value    |
| -------------------------------------------- | -------- |
| Enable Data API                              | Enabled  |
| Grant API access to new tables automatically | Disabled |
| Enable RLS on new tables automatically       | Enabled  |

The Data API is used by the API application's Supabase SDK.

Frontend applications do not communicate directly with the Supabase Data API.

## 9. Database Migration Strategy

All database changes are managed through versioned SQL migrations.

Migration files are stored in:

```text
supabase/migrations/
```

Initial migrations:

```text
202611220001_initial_schema.sql
202611220002_rls.sql
```

A subsequent security-hardening migration is planned.

### 9.1 Migration principles

1. Migrations are committed to Git.
2. Applied migrations must not be edited or deleted.
3. Schema changes require new migration files.
4. Migrations are reviewed before deployment.
5. Existing migration history must remain intact.
6. Avoid manual schema changes in Supabase Studio.
7. Database changes must be reproducible from the migration history.

An unapplied migration may be reviewed before deployment, but the project preference is to preserve existing files and add corrective migrations.

### 9.2 CLI commands

Authenticate:

```powershell
pnpm exec supabase login
```

Link the hosted project:

```powershell
pnpm exec supabase link
```

View migration history:

```powershell
pnpm exec supabase migration list
```

Create a migration:

```powershell
pnpm exec supabase migration new migration_name
```

Preview pending migrations:

```powershell
pnpm exec supabase db push --dry-run
```

Apply pending migrations:

```powershell
pnpm exec supabase db push
```

Migrations should be deployed only after reviewing their SQL and expected impact.

### 9.3 GitHub integration

Application code and migrations are stored in GitHub.

Automatic database migration deployment from GitHub is intentionally deferred.

The current workflow uses manual Supabase CLI deployment after review.

Future CI/CD may include migration validation on pull requests and controlled deployment after approval.

## 10. API Design

The API is a separate Next.js application.

Planned endpoint groups:

### Student authentication

```text
POST /api/student/auth/signup
POST /api/student/auth/login
POST /api/student/auth/logout
GET  /api/student/auth/me
```

### Student consultations

```text
GET   /api/student/consultants
GET   /api/student/consultations
POST  /api/student/consultations
PATCH /api/student/consultations/:id
```

The PATCH endpoint will support validated consultation actions such as rescheduling, cancellation and completion. The exact request contracts will be defined during implementation.

### Consultant authentication

```text
POST /api/consultant/auth/login
POST /api/consultant/auth/logout
GET  /api/consultant/auth/me
```

### Consultant consultations

```text
GET /api/consultant/consultations
GET /api/consultant/consultations/:id
```

Additional management endpoints will be introduced only where required.

### API conventions

- REST-style HTTP endpoints.
- Zod request validation.
- Consistent error responses.
- Correct HTTP status codes.
- Centralised authorization.
- Minimal response payloads.
- Pagination where appropriate.
- UTC timestamps in storage and API contracts.
- User-friendly local-time display in the frontend.

## 11. Environment Configuration

Environment variables are stored outside Git.

API environment variables will include:

```text
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
```

Additional secure session or server configuration variables will be documented when authentication is implemented.

Frontend applications will use an API base URL or a same-origin API proxy.

Do not commit `.env` files, database passwords, access tokens or service-role credentials.

## 12. Testing Strategy

Testing priorities:

### Database

- Foreign key constraints.
- Required fields and validation constraints.
- Consultation lifecycle transitions.
- Active/inactive account rules.
- RLS policies.
- Cross-user access restrictions.

### API

- Authentication success and failure.
- Unauthorized requests.
- Invalid request payloads.
- Student ownership enforcement.
- Consultant role permissions.
- Booking, rescheduling and cancellation.
- Completion/incompletion transitions.
- Consistent error responses.

### Security

- Student A cannot read Student B's consultations.
- Student A cannot modify Student B's consultations.
- A Manager cannot access unrelated consultations.
- Public signup cannot assign privileged roles.
- Inactive accounts cannot perform restricted operations.
- Privileged credentials are never exposed to the browser.
- Direct database access cannot bypass intended authorization rules.

### Frontend

- Login and logout flows.
- Form validation.
- Booking experience.
- Dashboard states.
- Loading and error handling.
- Consultation status updates.

## 13. Development Workflow

Development is performed using Windows, VS Code and PowerShell.

### Install dependencies

```powershell
pnpm install
```

### Start applications

The intended development ports are:

| Application       | Port |
| ----------------- | ---- |
| Student Portal    | 3000 |
| Consultant Portal | 3001 |
| API               | 3002 |

Application-specific development scripts will be configured as implementation progresses.

### Version control

Commit changes in small, meaningful units.

Examples:

```text
chore: initialise monorepo
feat(db): create consultation schema
fix(db): harden consultation RLS
feat(api): implement student authentication
feat(api): implement consultation booking
feat(student): add consultation dashboard
```

Never commit secrets.

## 14. Important Architecture Decisions

| Decision                                     | Rationale                                          |
| -------------------------------------------- | -------------------------------------------------- |
| Separate Student and Consultant applications | Clear user experiences and independent deployment  |
| Separate API application                     | Centralised business logic and replaceable backend |
| No Supabase SDK in frontend applications     | Clear backend boundary                             |
| Supabase Auth                                | Avoid custom credential infrastructure             |
| Separate students and consultants tables     | Explicit domain models                             |
| Consultant assignment per consultation       | Flexible scheduling relationships                  |
| Student-selected consultants                 | Simple, transparent booking workflow               |
| Controller/Service/Repository layering       | Separation of concerns and testability             |
| Hosted Supabase                              | Faster assessment development                      |
| Append-only SQL migrations                   | Traceability and reproducibility                   |
| Manual migration deployment                  | Controlled database changes                        |
| RLS plus API authorization                   | Defence in depth                                   |
| Minimal initial scope                        | Prioritise correctness and assessment requirements |

## 15. Assumptions and Scope

The following assumptions are made because the assessment does not specify detailed scheduling rules:

- Students select their consultant.
- Consultants are provisioned through a trusted process.
- Only active consultants are selectable.
- No consultation duration is required.
- No calendar availability integration is required.
- Overlapping bookings are not automatically prevented.
- Consultation cancellation preserves the record.
- No notification or email delivery system is required.
- No payment system is required.
- No student-team or guardian access is implemented.

These assumptions should be revisited if additional requirements are provided.

## 16. Future Enhancements

### 16.1 Shared development configuration

TypeScript, ESLint and Tailwind CSS configurations can be moved into reusable workspace packages.

Proposed structure:

```text
packages/
├── typescript-config/
├── eslint-config/
└── tailwind-config/
```

Benefits include consistent compiler settings, linting rules, theme tokens and reduced duplication across applications.

**Status:** Out of scope for the initial assessment.

### 16.2 Student teams and guardians

Students may eventually have teams consisting of parents, guardians or support people.

Potential tables:

```text
student_teams
student_team_members
team_member_permissions
```

Access must be explicit, revocable and permission-based.

Being a parent or guardian should not automatically grant access to student information.

### 16.3 Scheduling improvements

- Consultant availability.
- Consultation durations.
- Booking conflict prevention.
- Time-zone-aware scheduling.
- Calendar integration.
- Reminders and notifications.

### 16.4 Administration

- Consultant provisioning interface.
- Role management.
- Consultant reassignment.
- Audit logging.
- Advanced reporting.

### 16.5 Engineering improvements

- Automated CI/CD.
- Migration validation pipelines.
- Integration test environments.
- Centralised logging and monitoring.
- Shared UI design system.
- API contract generation.
- Rate limiting.

## 17. Implementation Progress

| Phase                                   | Status      |
| --------------------------------------- | ----------- |
| Requirements and architecture           | Completed   |
| Monorepo initialisation                 | Completed   |
| Student, Consultant and API scaffolding | Completed   |
| Workspace dependency installation       | Completed   |
| Hosted Supabase project setup           | Completed   |
| Supabase CLI linking                    | Completed   |
| Initial schema migration drafted        | Completed   |
| Initial RLS migration drafted           | Completed   |
| Migration dry run                       | Completed   |
| Security-hardening migration            | In progress |
| Apply hosted database migrations        | Pending     |
| Authenticated RLS testing               | Pending     |
| Student authentication API              | Pending     |
| Consultant authentication API           | Pending     |
| Consultation APIs                       | Pending     |
| Student Portal implementation           | Pending     |
| Consultant Portal implementation        | Pending     |
| End-to-end testing                      | Pending     |
| Final assessment review                 | Pending     |

Progress statuses describe implementation work and must be updated as each milestone is verified.

## 18. Current Development Checkpoint

As of 22 November 2026:

- The monorepo has been created.
- A8 dependency installation has been completed.
- Supabase CLI version 3.2.0 has been verified.
- A hosted Supabase project is linked.
- Two local migrations exist.
- The remote migration history is empty.
- The migration dry run identifies both existing migrations as pending.
- The existing SQL has been reviewed.
- Additional security hardening is required before applying migrations.

### Next actions

1. Finalise the security-hardening migration.
2. Review grants and RLS dependencies.
3. Preview all pending migrations.
4. Apply migrations to hosted Supabase.
5. Verify tables, policies and grants.
6. Implement authenticated RLS tests.
7. Implement student authentication in the API.
8. Continue with consultation endpoints and frontend integration.

## 19. Engineering Principles

The implementation should follow these principles:

- Prefer clarity over unnecessary abstraction.
- Keep business logic outside controllers.
- Validate all external inputs.
- Never trust client-supplied authorization information.
- Enforce least privilege.
- Preserve database migration history.
- Keep secrets server-side.
- Write maintainable, testable TypeScript.
- Prefer explicit behaviour over hidden assumptions.
- Prioritise mandatory assessment functionality.
- Document meaningful architectural trade-offs.
- Keep the README current throughout development.

## 20. Assessment Completion Checklist

Before submission, verify:

- All required functionality works.
- Authentication and logout are functional.
- Student consultation isolation is enforced.
- Consultant role restrictions work.
- Database migrations are reproducible.
- Required environment variables are documented.
- No secrets are committed.
- The application builds successfully.
- API errors are handled consistently.
- The README explains setup, assumptions and implementation.
- Known limitations are documented.
- The GitHub repository contains the final implementation.

---

This README is a living project document and should be updated whenever significant architecture, implementation or deployment decisions change.
