# Consultation LMS — Contour Technical Assessment

I've developed and deployed a Consultation LMS application using Next.js, TypeScript, Supabase, and Vercel. The solution includes separate Student and Consultant portals, supported by a shared backend API.

My focus was on delivering the core functionality while maintaining clean architecture, secure authentication and authorisation, database-level access controls, and maintainable code.

Below are the live deployments, test credentials, implementation details, and instructions for running the project locally.

## 1. Live Deployments

| Application | URL |
|---|---|
| Student Portal | https://consultation-lms-student.vercel.app |
| Consultant Portal | https://consultation-lms-consultant.vercel.app |
| Backend API | https://consultation-lms-api.vercel.app |

### Test Credentials

**Student Account**

- Email: `studenta@gmail.com`
- Password: `studentA`
- Note - You can create a new student, make sure you have the email where you can activate the account.

**Consultant Account**

- Email: `consultant1@mailinator.com`
- Password: `consultant1`

These accounts are intended for testing the application's functionality.

## 2. Features

**Student Portal**
- Student authentication
- Book consultations
- View upcoming and existing consultations
- Reschedule and cancel consultations

**Consultant Portal**
- Consultant authentication
- View assigned consultations
- Manage consultation statuses

**Backend**
- Shared API with role-based authorisation
- Request validation and business rules
- Supabase authentication and PostgreSQL database
- Row Level Security (RLS) for data protection

## 3. Tech Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Next.js API Route Handlers |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Monorepo | pnpm, Turborepo |
| Testing | Vitest |
| CI/CD | GitHub Actions, Vercel |

### Project Structure

```text
consultation-lms/
├── apps/
│   ├── student/       # Student portal
│   ├── consultant/    # Consultant portal
│   └── api/           # Shared backend API
├── supabase/
│   └── migrations/    # Versioned SQL migrations
├── .github/
│   └── workflows/     # CI pipeline
└── README.md
```

The portals communicate with the backend through same-origin API rewrites. The API manages authentication, validation, business logic, and database access.

## 4. Assumptions and Design Decisions

- Students and consultants have separate portals and authentication flows.
- Students can only access and manage their own consultations.
- Consultants can only access consultations assigned to them.
- Consultation updates follow defined status transition and scheduling rules.
- API authorisation and database-level RLS provide multiple layers of protection.
- A hosted Supabase project is used instead of a local database.
- The implementation prioritises the core assessment requirements, maintainability, and security.

## 5. Database and Migrations

Database changes are maintained as versioned SQL files in `supabase/migrations`.

Existing applied migrations are preserved, and subsequent changes are introduced through new migration files.

To apply migrations to a hosted Supabase project:

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref <project-ref>
pnpm exec supabase db push
```

Review pending changes before applying them to the database.

## 6. Running Locally

**Prerequisites:** Node.js 24, pnpm, and a configured Supabase project.

### Install dependencies

```bash
pnpm install
```

### Configure environment variables

Create `apps/api/.env.local`:

```env
SUPABASE_URL=<supabase-project-url>
SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>
ALLOWED_ORIGINS=http://student.localhost:3000,http://consultant.localhost:3001
API_PUBLIC_ORIGIN=http://127.0.0.1:3002
```

Create `apps/student/.env.local` and `apps/consultant/.env.local`:

```env
API_INTERNAL_URL=http://127.0.0.1:3002
```

### Start the applications

Run each command in a separate terminal from the repository root:

```bash
# Backend API
pnpm --dir apps/api exec next dev -p 3002 -H 127.0.0.1

# Student Portal
pnpm --dir apps/student exec next dev -p 3000 -H 0.0.0.0

# Consultant Portal
pnpm --dir apps/consultant exec next dev -p 3001 -H 0.0.0.0
```

**Local URLs**

| Application | URL |
|---|---|
| Student | http://student.localhost:3000 |
| Consultant | http://consultant.localhost:3001 |
| API | http://127.0.0.1:3002 |

The Supabase database must have the required migrations applied and appropriate test accounts configured.

## 7. Testing and Deployment

Run automated tests:

```bash
pnpm test
```

The Vitest tests cover key consultation workflows, including authorisation, booking, rescheduling, cancellation, and status management.

GitHub Actions runs automated checks and builds.

The application is deployed to Vercel as three independent projects, each configured with its own root directory and environment variables.

## 8. Future Improvements

Given additional time, I would focus on expanding integration and end-to-end testing, improving monitoring and error handling, and enhancing the consultation scheduling experience.