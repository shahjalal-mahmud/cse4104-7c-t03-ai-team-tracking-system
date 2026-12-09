# Security Policy

CourseLens handles student accounts, uploaded coursework, grades and API keys. We take security seriously, even though this is an academic project.

## Reporting a security problem

**Do not open a public GitHub issue, pull request or discussion for a vulnerability or an exposed credential.** Public reports can put students' data at risk before the problem is fixed.

Report it privately in one of these ways:

1. **GitHub private report (preferred):** go to the repository's **Security** tab and click **Report a vulnerability**
   (`https://github.com/shahjalal-mahmud/cse4104-7c-t03-ai-team-tracking-system/security/advisories/new`).
2. **Direct message:** contact the Team Leader, **Md Shahajalal Mahmud**, privately (personal message or email). Do not post it in a shared group chat.

Please include:

- What the problem is and where it is (file, endpoint or page)
- Steps to reproduce it
- What an attacker could do with it
- Any suggestion for a fix (optional)

Never include real passwords, tokens or personal data in the report. Describe where they are instead.

## What happens next

| Step | Target time |
| ---- | ----------- |
| We confirm we received your report | within 2 days |
| We assess the problem and tell you the plan | within 5 days |
| We fix it and tell you when it is done | as soon as possible, depending on severity |

Please keep the details private until the fix is released.

## If you exposed a credential (key, token, password)

Act immediately. A secret that reached GitHub, even for a few minutes, must be treated as stolen.

1. **Tell the Team Leader privately right away.**
2. **Revoke or rotate the secret first.** Removing it from the code does not make it safe.
   - Gemini API key → create a new key, delete the old one
   - GitHub token → delete it in GitHub settings and create a new one
   - Supabase service role key or database password → reset in the Supabase dashboard
   - `JWT_SECRET` → generate a new random value (this logs all users out)
3. Update the new value in your local `.env` and in the hosting dashboards (Render, Netlify). Never put it in the repository.
4. Remove the secret from the repository history (for example with `git filter-repo` or BFG) and force-push **only after the Team Leader agrees**.
5. Check the provider's usage logs for suspicious activity.
6. Write down what happened and what was changed, so the team learns from it.

## Rules for every team member

- `.env` files are git-ignored. Only `.env.example` files with **placeholder values** are committed.
- Keep secrets only in environment variables or the hosting dashboards. Never paste them into code, issues, pull requests, screenshots, chat messages or documentation.
- Do not log passwords, tokens, API keys, email addresses or commit messages.
- Secrets for the backend (database, JWT, GitHub, Gemini, Supabase) must never be placed in frontend variables (`VITE_*`).
- Use unique, strong passwords and enable two-factor authentication on GitHub, Supabase, Render and Netlify.
- Do not use real student data in screenshots or demo data. Use the demo seed.

## Supported versions

Only the latest code on the `main` branch is supported with security fixes.

## Scope

In scope: the CourseLens backend API, the frontend, authentication and authorisation, file upload and download, the GitHub and Gemini integrations, and deployment configuration.

Out of scope: problems in third-party services (GitHub, Supabase, Google, Render, Netlify). Report those to the provider.