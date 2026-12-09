# CourseLens – Project Overview

## What is CourseLens?

CourseLens is a website that helps a university instructor run a team-based software course. Every week, student teams hand in their work. CourseLens collects those submissions, checks them automatically, shows who did how much work on the team's code, and helps the instructor grade fairly.

## The problem it solves

In a team project course, the instructor has to answer questions like these every week:

- Did every team submit the right files, named correctly, before the deadline?
- Is the team's code link working?
- Did all team members really contribute, or did one person do everything?
- How can I grade many teams quickly and consistently?

Doing this by hand with emails, shared folders and manual code checking takes a lot of time and is easy to get wrong.

## Who uses it?

| Person          | What they do in CourseLens                                                                                                  |
|-----------------|-----------------------------------------------------------------------------------------------------------------------------|
| **Instructor**  | Sets up weekly tasks (milestones) and grading rubrics, reviews submissions and team activity, grades, and publishes results |
| **Team Leader** | One student per team. Creates the team, adds members, and submits the team's work each week                                 |
| **Student**     | Sees the team's tasks, deadlines, progress, contribution charts and published grades                                        |

## How it works

1. **Setup.** The instructor creates a weekly milestone: what to submit, which file names and types are needed, the deadline and the marking criteria.
2. **Teams form.** Students register. One student creates a team, gets an automatic team name such as `CSE4104-7C-T03`, links the team's GitHub project, and adds teammates.
3. **Submit.** The Team Leader uploads the required files. CourseLens checks them straight away: right names, right file types, size, working links. If something is wrong, the submission is rejected with a clear message and the leader can fix it and try again. Each team can submit only once per milestone.
4. **Read the work history.** CourseLens reads the team's public GitHub project and counts commits, active days and lines changed for each member.
5. **AI helper (optional).** The instructor can ask an AI assistant to review the team's activity. Before anything is sent, all names and emails are replaced with labels like "Member A". The AI only gives suggestions, always backed by real examples from the team's history.
6. **Grade and publish.** The instructor scores each criterion, approves the grade, and publishes it. Only then can the team see it.

## Key features

- Automatic checking of every submission before it is accepted
- Automatic team naming and numbering
- Contribution charts from GitHub, with a clear note that numbers do not measure effort or quality on their own
- AI-written review drafts that save time but never decide grades
- Rubric-based grading with a draft, approve and publish process
- Instructor-controlled settings, such as team size and allowed file types
- Grades export to a spreadsheet file (CSV)

## Privacy and fairness

- Students see only their own team's information.
- Names, usernames and emails are hidden from the AI service.
- Students never see AI reports. Only the instructor does.
- The AI cannot change or publish a grade. A human always makes the final decision.
- Grades stay hidden until the instructor publishes them.

## What CourseLens does not do

It does not check for copied work, judge code quality, run student code, handle private repositories, send notifications, or replace the instructor's judgment.

## Technology at a glance

| Part                     | Technology                      |
|--------------------------|---------------------------------|
| Website (what users see) | React                           |
| Server                   | Node.js with Express            |
| Database                 | PostgreSQL (hosted on Supabase) |
| File storage             | Supabase private storage        |
| Code history             | GitHub (read-only)              |
| AI                       | Google Gemini                   |

The browser talks only to the CourseLens server. The server talks to the database, to GitHub and to the AI service. Secret keys never reach the browser.

## Project information

|          |                                                                                                                                                       |
|----------|-------------------------------------------------------------------------------------------------------------------------------------------------------|
| Course   | CSE 4104 – Software Development III                                                                                                                   |
| Team     | CSE4104-7C-T03 (Section 7C)                                                                                                                           |
| Delivery | Phase 1 builds the core features. Phase 2 adds the less urgent features, such as profile editing, course settings, instructor accounts and CSV export |