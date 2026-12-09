<div align="center">

# CourseLens

### AI-Powered Academic Coursework & Team Contribution Tracking System

*One place to collect team submissions, verify them automatically, see who contributed what on GitHub, and grade fairly.*

![Course](https://img.shields.io/badge/Course-CSE%204104-1d4ed8)
![Team](https://img.shields.io/badge/Team-CSE4104--7C--T03-0f766e)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Tailwind-38bdf8)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-16a34a)
![Database](https://img.shields.io/badge/Database-PostgreSQL%20(Supabase)-336791)
![AI](https://img.shields.io/badge/AI-Google%20Gemini-8b5cf6)

**CSE 4104 – Software Development III**
Department of Computer Science and Engineering
Northern University of Business and Technology, Khulna

</div>

---

## Table of Contents

- [CourseLens](#courselens)
    - [AI-Powered Academic Coursework \& Team Contribution Tracking System](#ai-powered-academic-coursework--team-contribution-tracking-system)
  - [Table of Contents](#table-of-contents)
  - [1. Team Information](#1-team-information)
  - [2. About the Project](#2-about-the-project)
    - [Design principles](#design-principles)
  - [3. Features](#3-features)
    - [Core features](#core-features)
    - [Planned extras (if time allows)](#planned-extras-if-time-allows)
  - [4. How It Works](#4-how-it-works)
  - [5. User Roles](#5-user-roles)
  - [6. Technology Stack](#6-technology-stack)
  - [7. System Architecture](#7-system-architecture)
  - [8. Project Structure](#8-project-structure)
  - [9. Installation Instructions](#9-installation-instructions)
    - [Prerequisites](#prerequisites)
    - [1. Clone the repository](#1-clone-the-repository)
    - [2. Set up the backend](#2-set-up-the-backend)
    - [3. Set up the frontend](#3-set-up-the-frontend)
    - [Useful scripts](#useful-scripts)
  - [10. API Overview](#10-api-overview)
  - [11. Security and Privacy](#11-security-and-privacy)
  - [12. Screenshots](#12-screenshots)
  - [13. Deployment Link](#13-deployment-link)
  - [14. Development Progress](#14-development-progress)
  - [15. Development Plan](#15-development-plan)
  - [16. Git Workflow](#16-git-workflow)
  - [17. Acknowledgements](#17-acknowledgements)

---

## 1. Team Information

| Field       | Details                             |
| ----------- | ----------------------------------- |
| Project     | CourseLens                          |
| Team Name   | **CSE4104-7C-T03**                  |
| Section     | 7C                                  |
| Course      | CSE 4104 – Software Development III |
| Team Leader | Md Shahajalal Mahmud                |

| No. | Name                 | Student ID  | Role                              | GitHub                                                  |
| --- | -------------------- | ----------- | --------------------------------- | ------------------------------------------------------- |
| 1   | Md Shahajalal Mahmud | 11230321539 | Team Leader & AI Integration Lead | [shahjalal-mahmud](https://github.com/shahjalal-mahmud) |
| 2   | Preota Saha          | 11230321538 | Frontend Developer                | [Preota-Saha](https://github.com/Preota-Saha)           |
| 3   | Md Munna Sardar      | 11230321540 | Database Manager                  | [Mdmunnasardar](https://github.com/Mdmunnasardar)       |
| 4   | Hazera Islam Mim     | 11230321542 | Backend Developer                 | [hazeramim](https://github.com/hazeramim)               |

---

## 2. About the Project

In team-based project courses, an instructor must follow many teams across many weekly deliverables. The work is scattered over Google Classroom, GitHub repositories, live links and chat messages. Checking it all by hand is slow, so problems such as **inactive members (free-riding)** and **last-minute bulk pushes** are often found only at the final viva. Students also receive feedback late and have little view of their own progress.

**CourseLens** brings everything into one workflow:

1. The instructor publishes weekly **milestones** with deadlines, required files and a grading **rubric**.
2. Teams **submit** their work. Every submission is **validated automatically** before it is accepted.
3. The system reads each team's **public GitHub repository** and calculates **contribution metrics** per member.
4. An **AI assistant (Google Gemini)** drafts a progress summary and evidence-linked flags for the instructor.
5. The instructor **reviews, grades and publishes**. Students see their grade only after publication.

### Design principles

| Principle             | Meaning                                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Human in the loop** | AI only suggests. It can never create, change, approve or publish a grade. The instructor makes every final decision.                                                                |
| **Evidence-based**    | Every AI flag must cite real commits that exist in the data sent to the AI; flags without valid evidence are dropped.                                                                |
| **Privacy-aware**     | Names, usernames, emails, repository links, team names and file paths are removed or replaced by labels (e.g. "Member A") before anything reaches the AI. Source code is never read. |
| **Fair by design**    | Contribution numbers come from commit metadata only and are always shown with a disclaimer that they are not a measure of individual effort or quality.                              |
| **Reusable**          | Sections, team-name pattern, team size, registration code and commit filters are configurable per course offering.                                                                   |

---

## 3. Features

### Core features

| Area                       | What it does                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Authentication**         | Student registration with course registration code, JWT login (8-hour sessions), bcrypt password hashing, role-based access, instructor-assisted password reset.                                                   |
| **Team registration**      | Automatic team naming `CSE4104-[Section]-T[NN]` (e.g. `CSE4104-7C-T03`), server-assigned numbering, public GitHub repository verified at creation and permanently locked.                                          |
| **Team management**        | Team Leader adds and removes members, transfers leadership, edits the project title. One team per student, configurable minimum and maximum team size.                                                             |
| **Milestones and rubrics** | Weekly milestones with deadline, guidelines, required documents (file-name patterns such as `{TEAM}_Proposal.pdf`) and a rubric whose total must equal the maximum marks. Publish rules and deadline-order checks. |
| **Submissions**            | Leader-only, **one submission per milestone**, multipart upload to private storage, late submissions accepted and flagged, signed 60-second download links.                                                        |
| **Automatic validation**   | Blocking checks before anything is stored: required fields, team name format, exact file names, real file type (detected from file bytes), 10 MB limit, public repository reachable.                               |
| **GitHub integration**     | Read-only sync of all branches, commit attribution to members (login → email → noreply address), manual and submission-triggered sync, cooldown and rate-limit handling.                                           |
| **Contribution analytics** | Commits, active days, lines changed and share per member and per team for any milestone period; merge and bot commits excluded by default; every chart has a table view.                                           |
| **Instructor dashboard**   | Per-milestone overview of all teams: submission status, late flag, grade status, last sync.                                                                                                                        |
| **Grading workflow**       | Rubric-based scoring with `draft → approved → published` lifecycle, confirmation dialogs and student visibility only after publication.                                                                            |
| **AI review (Gemini)**     | Anonymised, schema-validated, evidence-linked review drafts for the instructor, with advisory banner, dismiss option and hourly rate limit.                                                                        |
| **Student view**           | Own team, milestones with countdowns, validation reports, own contribution charts and published grades with feedback.                                                                                              |

### Planned extras (if time allows)

- AI-suggested viva questions based on each student's commits
- Email or in-app notifications for deadlines and new feedback
- Weekly report export as PDF
- Grades export as CSV, profile editing and course settings screen (Phase 2)

---

## 4. How It Works

```mermaid
flowchart LR
    A[Instructor creates and publishes milestone] --> B[Team Leader submits files]
    B --> C{Automatic validation}
    C -- fails --> D[Rejected, nothing stored, clear report]
    D --> B
    C -- passes --> E[Submission stored and GitHub sync starts]
    E --> F[Contribution metrics and charts]
    F --> G[Optional AI review draft for instructor]
    G --> H[Instructor scores rubric]
    F --> H
    H --> I[Approve and publish grade]
    I --> J[Students see grade and feedback]
```

---

## 5. User Roles

| Role            | Stored as                                    | Can do                                                                                                                                  |
| --------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Instructor**  | `users.role = instructor`                    | Manage milestones and rubrics, view all teams (read-only), sync GitHub, request AI reviews, grade and publish, reset student passwords. |
| **Team Leader** | Student with `team_members.is_leader = true` | Everything a student can do, plus manage the team, submit milestones and start a manual sync.                                           |
| **Student**     | `users.role = student`                       | View own team, milestones, submission results, contribution charts and published grades.                                                |

A student can only access their own team's data. Instructors can never change a team or submit on behalf of a team.

---

## 6. Technology Stack

| Layer           | Technology                                                            |
| --------------- | --------------------------------------------------------------------- |
| Frontend        | React 18, Vite, React Router 6, Tailwind CSS 3, Recharts              |
| Backend         | Node.js 22 LTS, Express 4 (ES modules)                                |
| Database        | PostgreSQL 15 (hosted on Supabase), `pg` driver, plain SQL migrations |
| File storage    | Supabase Storage (private bucket)                                     |
| Authentication  | JWT (HS256), bcryptjs                                                 |
| Validation      | zod (backend), custom validators (frontend)                           |
| Security        | helmet, CORS allow-list, parameterised SQL, file-type detection       |
| AI integration  | Google Gemini API                                                     |
| External API    | GitHub REST API (read-only)                                           |
| Code quality    | ESLint, Prettier, Vitest and Supertest (backend)                      |
| Design          | Figma, Google Stitch AI                                               |
| API testing     | Postman                                                               |
| Version control | Git and GitHub                                                        |
| Deployment      | Netlify (frontend), Render (backend), Supabase (database and storage) |

---

## 7. System Architecture

```mermaid
flowchart LR
    B[Browser: React SPA] -->|HTTPS JSON and multipart| A[Express REST API]
    A -->|pg driver| D[(PostgreSQL on Supabase)]
    A -->|Supabase client| S[(Private file bucket)]
    A -->|read-only REST| G[GitHub API]
    A -->|anonymised JSON| M[Gemini API]
```

- The browser talks **only** to the backend. Secrets never reach the frontend.
- Backend layering: `routes → middleware → controllers → services → models → database`. All business rules live in services; SQL lives only in models.
- GitHub sync and AI review run as **background jobs** inside the single backend process; their state is stored in the database and the UI polls every 3 seconds. Unfinished jobs are marked `INTERRUPTED` on server start.
- Multi-table writes (team creation, submission, grading) run in one database transaction.

---

## 8. Project Structure

```text
cse4104-7c-t03-ai-team-tracking-system/
├── backend/                      # Node.js + Express REST API
│   ├── scripts/                  # Smoke-test scripts (teams, milestones, submissions, sync)
│   └── src/
│       ├── config/               # env, constants, database pool
│       ├── controllers/          # Request handlers
│       ├── db/                   # Migrations (001–008), migrate and seed scripts
│       ├── jobs/                 # Background job runner, startup recovery
│       ├── middleware/           # Auth, roles, team access, upload, validation, errors
│       ├── models/               # SQL only, one file per table
│       ├── routes/               # Route definitions mounted under /api
│       ├── services/             # Business rules, GitHub, storage, metrics, grading
│       ├── utils/                # AppError, dates, pagination, DTO helpers
│       ├── validators/           # zod schemas
│       ├── app.js
│       └── server.js
├── frontend/                     # React + Tailwind client
│   └── src/
│       ├── api/                  # API client and one module per area
│       ├── context/              # Auth and team state
│       ├── hooks/                # useApi, usePolling
│       ├── routes/               # Protected, role and team route guards
│       ├── components/           # layout, common, team, milestone, submission, charts, grading
│       ├── pages/                # auth, student, instructor pages
│       ├── utils/                # dates, errors, status labels, validators
│       └── styles/
├── documentation/                # Proposal, SRS, diagrams, reports
├── screenshots/                  # UI screenshots used in this README
├── presentation/                 # Slides and demo material
├── testing/                      # Test cases and test reports
├── .gitignore
└── README.md
```

---

## 9. Installation Instructions

### Prerequisites

- **Node.js 22 LTS** and npm
- A **Supabase** project (PostgreSQL 15 database and one **private** storage bucket)
- A **GitHub personal access token** with read-only access to public repositories
- A **Google Gemini API key** (needed only for the AI review feature)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/shahjalal-mahmud/cse4104-7c-t03-ai-team-tracking-system.git
cd cse4104-7c-t03-ai-team-tracking-system
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Fill in `backend/.env` (values are never committed):

| Variable                    | Purpose                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `NODE_ENV`                  | `development`, `test` or `production`                      |
| `PORT`                      | Backend HTTP port                                          |
| `DATABASE_URL`              | Supabase PostgreSQL connection string (SSL)                |
| `JWT_SECRET`                | At least 32 random characters                              |
| `JWT_EXPIRES_IN`            | `8h`                                                       |
| `BCRYPT_ROUNDS`             | `10`                                                       |
| `FRONTEND_ORIGIN`           | The only allowed CORS origin, e.g. `http://localhost:5173` |
| `SUPABASE_URL`              | Supabase project URL (storage only)                        |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side storage key                                    |
| `SUPABASE_BUCKET`           | Name of the private bucket                                 |
| `GITHUB_TOKEN`              | Read-only GitHub token                                     |
| `GEMINI_API_KEY`            | Gemini key (AI review)                                     |
| `GEMINI_MODEL`              | Gemini model name                                          |
| `SEED_INSTRUCTOR_NAME`      | Name of the first Instructor                               |
| `SEED_INSTRUCTOR_EMAIL`     | Email of the first Instructor                              |
| `SEED_INSTRUCTOR_PASSWORD`  | Password of the first Instructor                           |

Create the tables, seed the course and the first instructor, then start the API:

```bash
npm run migrate     # apply SQL migrations
npm run seed        # create course offering and first Instructor (safe to run twice)
npm run dev         # start the API with file watching
```

Check that it works: open `http://localhost:<PORT>/api/health` and you should see `{ "success": true, "data": { "status": "ok" } }`.

> Run **exactly one** backend instance against a database. Background jobs rely on this.

### 3. Set up the frontend

```bash
cd ../frontend
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Set the backend address in `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:<PORT>/api
```

Start the app:

```bash
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`) and log in with the seeded instructor account, or register a student account using the course registration code.

### Useful scripts

| Where    | Command                                                 | Purpose                                                     |
| -------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| backend  | `npm run dev`                                           | Start API with file watching                                |
| backend  | `npm start`                                             | Start API (production)                                      |
| backend  | `npm run migrate`                                       | Apply pending migrations                                    |
| backend  | `npm run seed`                                          | Seed offering and first Instructor                          |
| backend  | `npm run seed:demo`                                     | Add demo students, teams and milestones (not in production) |
| backend  | `npm run purge:offering`                                | Delete an offering's data and stored files                  |
| backend  | `npm test`                                              | Run backend tests (Vitest)                                  |
| backend  | `npm run lint`                                          | ESLint and Prettier check                                   |
| backend  | `npm run smoke:teams`, `smoke:milestones`, `smoke:sync` | Quick API smoke tests                                       |
| frontend | `npm run dev`                                           | Start the dev server                                        |
| frontend | `npm run build`                                         | Production build                                            |
| frontend | `npm run preview`                                       | Preview the production build                                |
| frontend | `npm run lint`                                          | Lint the code                                               |

---

## 10. API Overview

All endpoints are under `/api`, use JSON (except file upload and CSV export) and return a uniform envelope:

```json
{ "success": true, "data": { }, "meta": { } }
{ "success": false, "error": { "code": "TEAM_NAME_TAKEN", "message": "…", "details": { } } }
```

| Area        | Examples                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Auth        | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`                                                         |
| Course      | `GET /course`                                                                                                     |
| Teams       | `POST /teams`, `GET /teams/me`, `POST /teams/:teamId/members`, `POST /teams/:teamId/leader`                       |
| Milestones  | `POST /milestones`, `PUT /milestones/:id/rubric`, `POST /milestones/:id/publish`, `GET /milestones/:id/dashboard` |
| Submissions | `POST /teams/:teamId/milestones/:milestoneId/submissions`, `GET /submissions/:id`, signed file download           |
| GitHub      | `POST /teams/:teamId/github/sync`, `GET /teams/:teamId/commits`, `GET /teams/:teamId/metrics`                     |
| AI review   | `POST /submissions/:id/ai-reviews`, `GET /ai-reviews/:id`, `POST /ai-reviews/:id/dismiss` (instructor only)       |
| Grading     | `PUT /submissions/:id/grade`, `POST …/grade/approve`, `…/publish`, `…/unpublish`                                  |

Every endpoint checks authentication, role and team ownership on the server.

---

## 11. Security and Privacy

- **Passwords** are stored only as bcrypt hashes and never returned or logged.
- **JWT** (HS256, 8 hours); every route except health, register and login requires a valid token.
- **Authorisation on the server** for every action; leadership is looked up in the database, never trusted from the token.
- **Data isolation:** students can reach only their own team's data.
- **Hidden internals:** students never see AI reports, draft or unpublished grades, or internal statuses such as `ai_reviewed` or `graded`.
- **Uploads:** file type decided from file bytes, only PDF and DOCX, 10 MB limit, private bucket, signed download URLs valid for 60 seconds, storage paths never exposed.
- **Hardening:** helmet, strict CORS allow-list, 100 KB JSON limit, zod validation, parameterised SQL, no stack traces in production errors.
- **AI privacy:** names, usernames, emails, repository URLs, team names, file paths and source code are never sent to Gemini; an automated test checks the serialised request.
- **GitHub:** read-only access to public repositories only.

---

## 12. Screenshots

> Screenshots will be added after the frontend is complete.

| Page                                  | Preview       |
| ------------------------------------- | ------------- |
| Login and registration                | *Coming soon* |
| Student dashboard                     | *Coming soon* |
| Team page and sync status             | *Coming soon* |
| Submission form and validation report | *Coming soon* |
| Contribution charts                   | *Coming soon* |
| Instructor milestone dashboard        | *Coming soon* |
| Submission review and grading         | *Coming soon* |

<!-- Add images like this once available:
![Login page](screenshots/login.png)
-->

---

## 13. Deployment Link

| Part                 | Host     | Link                       |
| -------------------- | -------- | -------------------------- |
| Frontend             | Netlify  | *Will be added in Week 11* |
| Backend              | Render   | *Will be added in Week 11* |
| Database and storage | Supabase | Private                    |

---

## 14. Development Progress

| Module                                                                        | Status        |
| ----------------------------------------------------------------------------- | ------------- |
| Requirements, use cases, data model, API specification, architecture          | ✅ Done        |
| Database schema and migrations                                                | ✅ Done        |
| Backend: authentication, teams, milestones, submissions, validation           | ✅ Done        |
| Backend: GitHub sync, commit attribution, contribution metrics                | ✅ Done        |
| Backend: grading workflow and milestone dashboard                             | ✅ Done        |
| Frontend: routing skeleton, authentication flow, student and instructor pages | 🚧 In progress |
| AI review integration (Gemini)                                                | ⏳ Planned     |
| Phase 2 extras (profile, course settings, CSV export, dry-run check)          | ⏳ Planned     |
| Deployment                                                                    | ⏳ Planned     |

---

## 15. Development Plan

| Week | Work                                                  | Main Owner        |
| ---- | ----------------------------------------------------- | ----------------- |
| 2    | Proposal, GitHub repository, README, team sheet       | Everyone          |
| 3    | SRS document and first diagrams                       | Leader, Backend   |
| 4    | Architecture, ER diagram, API list                    | Database, Backend |
| 5    | Figma wireframes (login, dashboards, submission page) | Frontend          |
| 6    | Backend: authentication, database, main APIs          | Backend, Database |
| 7    | Frontend pages and API connection                     | Frontend          |
| 8    | GitHub API and Gemini integration                     | Leader (AI Lead)  |
| 9    | Feature completion, dashboard charts, major bug fixes | Everyone          |
| 10   | Testing: functional, API, UI and AI response checks   | Everyone          |
| 11   | Deployment (Netlify and Render)                       | Leader, Backend   |
| 12   | Final report, user manual, API documentation          | Everyone          |
| 13   | Presentation slides and demo practice                 | Everyone          |
| 14   | Final presentation and viva                           | Everyone          |

---

## 16. Git Workflow

| Branch           | Purpose                       |
| ---------------- | ----------------------------- |
| `main`           | Stable, submission-ready code |
| `development`    | Merged work in progress       |
| `frontend`       | UI work                       |
| `backend`        | API and database work         |
| `ai-integration` | Gemini and GitHub API work    |

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: add team creation`). Every member pushes weekly using separate branches. `.env` files are never committed.

---

## 17. Acknowledgements

- **CSE 4104 – Software Development III**, Department of CSE, Northern University of Business and Technology, Khulna, and our course instructor for guidance and feedback.
- Open platforms used in this project: GitHub REST API, Supabase, Google Gemini.

<div align="center">

**CourseLens** · Team CSE4104-7C-T03 · Built for CSE 4104

</div>