# 10 – UI Routes and Text

This file fixes the frontend routes and the texts that other documents refer to. Texts not listed here may be chosen by the builder (short, plain English) and must be listed at the end of the answer.

## 1. Routes

| Route                                           | Page                                                                       | Who                    | Ph  |
| ----------------------------------------------- | -------------------------------------------------------------------------- | ---------------------- | --- |
| `/login`                                        | LoginPage                                                                  | Visitor                | 1   |
| `/register`                                     | RegisterPage                                                               | Visitor                | 1   |
| `/profile`                                      | ProfilePage                                                                | Any user               | 2   |
| `/dashboard`                                    | StudentDashboardPage                                                       | Student                | 1   |
| `/team/create`                                  | CreateTeamPage                                                             | Student without a team | 1   |
| `/team`                                         | TeamPage (own team, members, sync status)                                  | Student with a team    | 1   |
| `/milestones/:milestoneId`                      | MilestonePage (guidelines, submission, validation report, published grade) | Student                | 1   |
| `/milestones/:milestoneId/submit`               | SubmitPage                                                                 | Team Leader            | 1   |
| `/contribution`                                 | ContributionPage (own metrics and team charts)                             | Student                | 1   |
| `/instructor`                                   | InstructorDashboardPage                                                    | Instructor             | 1   |
| `/instructor/milestones`                        | MilestoneListPage                                                          | Instructor             | 1   |
| `/instructor/milestones/new`                    | MilestoneEditPage (create)                                                 | Instructor             | 1   |
| `/instructor/milestones/:milestoneId/edit`      | MilestoneEditPage (edit, documents, rubric, publish)                       | Instructor             | 1   |
| `/instructor/milestones/:milestoneId/dashboard` | MilestoneDashboardPage                                                     | Instructor             | 1   |
| `/instructor/submissions/:submissionId`         | SubmissionReviewPage (validation, charts, AI report, grade form)           | Instructor             | 1   |
| `/instructor/teams`                             | TeamListPage                                                               | Instructor             | 1   |
| `/instructor/teams/:teamId`                     | TeamDetailPage                                                             | Instructor             | 1   |
| `/instructor/students`                          | StudentsPage (set a new student password)                                  | Instructor             | 1   |
| `/instructor/settings`                          | SettingsPage                                                               | Instructor             | 2   |
| `/instructor/instructors`                       | InstructorsPage                                                            | Instructor             | 2   |

Behaviour:

- After login or registration: Instructor → `/instructor`; Student → `/dashboard`.
- A visitor opening a protected route goes to `/login`. An expired token goes to `/login?reason=expired`.
- A student opening an Instructor route, or an Instructor opening a student route, is redirected to their own dashboard.
- A student without a team who opens `/team` or `/contribution` is redirected to `/team/create`.

## 2. Status labels

| Value                                    | Shown as                     | Shown to                         |
| ---------------------------------------- | ---------------------------- | -------------------------------- |
| `not_submitted`                          | Not submitted                | Instructor                       |
| `checked`                                | Checked                      | Instructor                       |
| `ai_reviewed`                            | AI reviewed                  | Instructor                       |
| `graded`                                 | Graded (approved)            | Instructor                       |
| `published` (Instructor view)            | Grade published              | Instructor                       |
| `submitted` (student status)             | Submitted                    | Student, Team Leader             |
| `published` (student status)             | Graded                       | Student, Team Leader             |
| Grade `draft` / `approved` / `published` | Draft / Approved / Published | Instructor                       |
| Milestone `draft` / `published`          | Draft / Published            | Instructor                       |
| Late flag                                | Late                         | Instructor, Student, Team Leader |

Students and Team Leaders never see the labels "Checked", "AI reviewed" or "Graded (approved)".

## 3. Fixed texts

**Contribution disclaimer** (shown next to every contribution chart and table; business rule on interpretation):

> Contribution data is based only on commit metadata (number of commits, active days and lines changed). It is not a definitive measure of individual effort, skill or quality. Teams work in different ways, so this data must be read together with other evidence.

**AI advisory banner** (shown wherever AI content appears, Instructor only):

> AI-generated draft for the instructor. It is advisory only, can be wrong, and never changes a grade or a status by itself. Check the linked commits before relying on any flag.

**AI unavailable message:**

> AI review is unavailable. You can still grade manually.

**No commit data (empty state):**

> No commit data yet.

**Deadline passed:** `Deadline passed`. **Countdown format:** `{d}d {h}h {m}m left`.

**Privacy notice** (Phase 2, student pages):

> CourseLens reads public commit information from your team's GitHub repository: commit time, message, author, and counts of lines and files changed. It never reads your source code. For the instructor's AI review, this information is anonymised first: names, usernames, emails, repository links, team names and file paths are removed or replaced before anything is sent. Students never see AI reports. AI output never decides a grade.

**Dry-run button** (Phase 2): `Check my files`. **Submit button:** `Submit`. **Confirm text before submit:** `You can submit only once for this milestone. Continue?`

**Not-submittable messages:**

- Team too small: `Your team needs at least {min} members before you can submit.`
- Not the leader: `Only the Team Leader can submit.`
- Validation failed: `Submission failed validation. Nothing was stored.`

**Repository permanence note** (create-team form): `The repository cannot be changed after the team is created. Check the link carefully.`

**Password reset note** (Students page): `Tell the student the new password personally. They can change it after logging in.`

## 4. Date and number display

- Dates: `DD MMM YYYY, hh:mm A` in Asia/Dhaka (for example `09 Nov 2026, 11:59 PM`).
- Scores: up to 2 decimals. Percentages: up to 1 decimal, with `%`.
- Every chart has a "Show as table" toggle.