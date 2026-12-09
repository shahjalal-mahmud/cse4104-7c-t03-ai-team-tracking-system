# Contributing to CourseLens

Thank you for working on CourseLens (Team CSE4104-7C-T03). This guide explains how we set up the project, name branches, write commits, open pull requests and run checks. Please read it once before your first change.

## 1. Set up the project

Full installation steps are in the [README](README.md#9-installation-instructions). In short:

```bash
git clone https://github.com/shahjalal-mahmud/cse4104-7c-t03-ai-team-tracking-system.git
cd cse4104-7c-t03-ai-team-tracking-system

# Backend
cd backend
npm install
cp .env.example .env       # then fill in your own values (Windows: copy)
npm run migrate
npm run seed
npm run dev

# Frontend (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

Requirements: Node.js 22 LTS, npm, a Supabase project (database and a private storage bucket), a read-only GitHub token and a Gemini API key.

**Never commit real secrets.** `.env` files are git-ignored. Only `.env.example` files with placeholder values are committed. If you accidentally expose a key, follow [SECURITY.md](SECURITY.md) immediately.

## 2. Branches

| Branch           | Purpose                                      | Who merges into it     |
| ---------------- | -------------------------------------------- | ---------------------- |
| `main`           | Stable, submission-ready code                | Team Leader only       |
| `development`    | Integration of finished work                 | Via pull request       |
| `frontend`       | UI work                                      | Frontend developer     |
| `backend`        | API and database work                        | Backend / Database     |
| `ai-integration` | Gemini and GitHub integration work           | AI Integration Lead    |

Workflow:

1. Update your area branch: `git checkout frontend && git pull`.
2. For a larger task, create a short-lived topic branch from it: `git checkout -b feat/team-page`.
   Topic branch names use `type/short-description` in lowercase with hyphens (`feat/`, `fix/`, `docs/`, `refactor/`, `chore/`).
3. Make small, focused changes and commit often.
4. Open a pull request into `development` (never directly into `main`).
5. After review and passing checks, the PR is merged. The Team Leader merges `development` into `main` for releases.

Do **not** force-push to `main` or `development`. Do not push directly to them.

## 3. Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(optional scope): <short summary in present tense>
```

| Type       | Use for                                       |
| ---------- | --------------------------------------------- |
| `feat`     | A new feature                                 |
| `fix`      | A bug fix                                     |
| `docs`     | Documentation only                            |
| `style`    | Formatting, no code change                    |
| `refactor` | Code change that is not a fix or a feature    |
| `test`     | Adding or changing tests                      |
| `chore`    | Tooling, dependencies, configuration          |
| `ci`       | GitHub Actions and CI configuration           |

Examples:

```
feat(team): add leader transfer dialog
fix(submission): reject file names with wrong case
docs: update installation steps
```

Keep the summary under about 72 characters. Explain *why* in the commit body when it is not obvious.

## 4. Pull requests

1. Push your branch and open a PR into `development`.
2. Fill in the pull request template: what changed, why, how you tested it, and the related issue (`Closes #12`).
3. Include screenshots for any visible UI change.
4. Make sure the CI checks pass. Fix failures before asking for review.
5. Request a review from the person named in [CODEOWNERS](.github/CODEOWNERS) for that area. At least one teammate must approve before merging.
6. Keep PRs small. One topic per PR is easier to review.
7. Resolve review comments by pushing new commits, then re-request review.

## 5. Run checks locally

Run these before you push. CI runs the same checks on every pull request.

**Backend** (`backend/`)

```bash
npm run lint      # ESLint and Prettier
npm test          # Vitest unit and integration tests (needs a test database)
```

**Frontend** (`frontend/`)

```bash
npm run lint
npm run build     # must complete without errors
```

## 6. Coding rules

**Backend**
- Follow the layering `routes → middleware → controllers → services → models`. Business rules go in **services**; SQL goes only in **models** with parameterised queries (`$1, $2`).
- Throw `AppError(code, httpStatus, message, details)` for expected errors.
- Constants (limits, windows) live in `config/constants.js`, not inline.
- Applied migrations are never edited. Fix a schema problem with a **new** numbered migration file.
- Never log passwords, tokens, API keys, emails or commit messages.

**Frontend**
- Use only the agreed stack: React, React Router, Tailwind CSS, Recharts. Ask the team before adding a library.
- All API calls go through `src/api/`. Do not call `fetch` directly inside components.
- Every data view needs loading, empty and error states, and every action needs a success or error message.
- Never use `dangerouslySetInnerHTML`.
- Forms must validate input before sending, but the server remains the authority.

**Everyone**
- Students and Team Leaders must never see AI data, unpublished grades or internal statuses. Keep that rule in every change.
- Follow [.editorconfig](.editorconfig) (2 spaces, LF line endings, final newline).
- No secrets, personal data or large binary files in the repository.

## 7. Reporting bugs and requesting features

Use the GitHub issue templates (**Bug report** or **Feature request**). Search existing issues first to avoid duplicates. For security problems or exposed credentials, **do not open a public issue**; follow [SECURITY.md](SECURITY.md).

## 8. Documentation

If your change affects behaviour, update the related documentation (README, API specification, business rules) in the same pull request.