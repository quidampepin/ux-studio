# UX Studio

A self-hosted suite of UX research tools: **top tasks**, **card sorting**, **tree testing**, **usability testing** (moderated or on their own), **first-click**, **five-second** and **preference tests**, and **surveys**. Create a study, send a link to participants, and get the full analysis in your browser.

It's one HTML page plus a small Google Apps Script that stores everything in a Google Sheet you own. No server to run, no build step, no dependencies, no subscription. Hosting is free on GitHub Pages, and the data lives in your own Google Drive.

![Choosing a study type](screenshots/new-study.png)

## The tools

| | What it answers | Highlights |
|---|---|---|
| **Top tasks** | Which few tasks matter most to your audience? | Gerry McGovern's method: people choose their top 5 from a long, shuffled list and rank them. Long-neck chart, top tasks (the first 25% of the vote), comparison between audiences, missing tasks suggested. |
| **Card sort** | How do people group and name your content? | Open, closed and hybrid sorts. Similarity matrix, dendrogram, placement matrix, category merging, representative sorts. |
| **Tree test** | Can people find things in your menu structure, before any visual design? | Success and directness per task with confidence ranges, first clicks, wrong destinations, paths through the tree. |
| **Usability test** | Can people complete real tasks on your site or prototype? | Moderated sessions with a note-taking screen (outcomes, timings, timestamped notes), or unmoderated tasks with a check question. Success with ranges, ease ratings, SUS, and a findings board. |
| **First-click test** | On a screenshot or mockup, do people click the right place first? | Correct areas drawn on the image, click maps for each language, success with confidence ranges, time to first click. |
| **Five-second test** | What do people remember and understand from a quick look? | Timed exposure (3–10 s), then your questions, with the survey's analysis and theme coding. |
| **Preference test** | Which of two to four designs do people prefer, and why? | Shuffled order, share for each design with likely ranges, a position-bias check, reasons tagged by theme. |
| **Survey** | What do people think, and how many think it? | 10 question types including rating scales, matrices, SUS and NPS. Page breaks, display logic, cross-tabs, coding of open answers. |

They fit together as a research cycle: **top tasks** to learn what matters most, a **card sort** to discover how people think about your content, a **tree test** to check the structure you built from it, a **first-click test** once there's a design, a **usability test** once people can click through it, **five-second** and **preference tests** for first impressions and design choices, and a **survey** whenever you need numbers or opinions.

## Shared by all tools

**For participants**
- **Bilingual English/French interface**, with a language switch and separate wording for every item in each language
- **Accessible**: everything works with a keyboard and a screen reader, and on phones
- **Progress saved in the browser**, so a reload or a closed tab doesn't lose work. If a submission fails, answers can be retried or downloaded as a file.
- **Optional questions** before or after a card sort or tree test (multiple choice or text), plus a closing comment

**For you (the only admin)**
- **Bilingual admin**: an English/French toggle for the whole admin side, analysis included
- **One studies list** for all tools, with preview (never saved), Draft / Open / Closed status, an optional response cap, duplicate, and JSON import/export of studies
- **Participant links**, optionally with `&lang=fr` and `&pid=` to tag participants from a recruitment panel
- **Response review**: quality flags, include or exclude any response, view it in full, delete it
- **Filter by audience**: limit every analysis to participants who gave a particular answer to a multiple-choice question
- **CSV exports** for Excel, plus a full JSON backup

## Card sort

![A participant sorting cards](screenshots/participant-sort.png)

- Drag and drop, tap-to-place on phones, or a "Move to…" menu from the keyboard. Undo, an optional "Not sure" pile, optional card descriptions.
- **Analysis**:
  - **Overview** with the strongest pairs and the least settled cards
  - **Category standardization**: merge participants' group names that mean the same thing, with suggestions from similar wording and card overlap, across languages
  - **Placement matrix** and **similarity matrix**
  - **Dendrogram** with an adjustable cut line
  - **Representative sorts**: the actual sorts that agree most with everyone else's

| Dendrogram | Similarity matrix |
|---|---|
| ![Dendrogram](screenshots/dendrogram.png) | ![Similarity matrix](screenshots/similarity-matrix.png) |

## Tree test

![A participant browsing the tree for a task](screenshots/tree-test-participant.png)

- **Building the test**: type or paste the tree as an indented list (two spaces or a tab per level, `English | Français` per line). Spreadsheet columns work too. Then write tasks and tick the correct answers in the tree. Renaming items later keeps the correct answers attached.
- **Participant options**: shuffled tasks, skipping, “It’s not in this menu” with a suggestion of where they'd look, a confidence rating after each task, and choosing at any level or only at the bottom level.
- **Analysis**:
  - **Per task**: success with a 95% range, directness, first-click accuracy and median time
  - **Task details**: where people started, where they ended up, a tree of the paths they took, and the most common click sequences

![Tree test results by task](screenshots/tree-test-results.png)
![Details for one task](screenshots/tree-test-task.png)

## Survey

- **Question types**: single choice, multiple choice, Likert scale (ready-made bilingual label sets for agreement, satisfaction, ease, clarity, frequency, importance and likelihood, or your own, with optional "Not applicable"), numeric rating scale, matrix, text, number, NPS, SUS, text blocks and page breaks. Each can have help text, a required flag, "Other (please specify)" and shuffled choices.
- **Display logic**: show a question only if an earlier answer is (or isn't) a given choice, is at most or at least a value on a scale or number (for example, a follow-up only for ratings of 1 or 2), or was answered at all.
- **Analysis**:
  - **Summary per question**: distributions, means with a likely range, top-2 box, NPS with promoters and detractors, and SUS scored 0–100 with an adjective rating
  - **Cross-tabs** between any two choice or scale questions
  - **Open answers**: tag each answer with themes and count them
- **Wide CSV export**: one row per person, one column per answer.

![Survey summary](screenshots/survey-summary.png)

## Image tests: first-click, five-second, preference

Images are files you put in the **same repository as your published `index.html`**, for example in an `images` folder, and refer to by path (`images/home-en.png`) or full address. Each image can have an English and a French version.

- **First-click**: participants read a task, show the page, and click once. In the editor you draw the correct areas on each image by dragging (separately for the French image, or copy the English ones). Results show success with a 95% range, time to first click, and a click map for each language with correct and wrong clicks.
- **Five-second**: the page appears for a set time (5 seconds by default) once it has loaded, then your questions follow. It starts with two open questions, “What do you remember?” and “What is this page for?”, which you can change. Analysis is the survey's, including theme coding.
- **Preference**: two to four designs, side by side on a computer and stacked on a phone, in shuffled order, each with a “view larger” option. Then an optional “why?”. Results flag whether the leading design's advantage is larger than chance at your sample size, and check for position bias.

![First-click map](screenshots/first-click-map.png)
![Preference results](screenshots/preference-results.png)

> **Accessibility:** image tests are inherently visual, so screen reader users can't take them. Use them alongside, not instead of, tree tests and surveys, which work fully with keyboards and screen readers.

## Top tasks

Gerry McGovern's top tasks method, as used for Canada.ca. You list what people come to your site to do, usually 50 to 100 tasks, in their words. Each participant sees the list in a fresh random order, chooses up to five (the number is adjustable), then puts them in order of importance. They can also suggest a task that's missing.

The result is the **long neck**: a handful of tasks get a large share of the vote, and a long tail gets very little. The **top tasks** are those that together take the first quarter of the vote. They're what the site must make easy, and the ones to measure and test first. They're also good scenarios for tree tests and usability tests.

- **Weighting**: when people rank their choices, the first counts 5 points, down to 1 for the fifth (with five choices).
- **Audiences**: add a multiple-choice question such as “Who are you?” to compare each group's top 10, or to filter the whole analysis. Tasks that matter to one group but rank low overall are flagged.
- **Groups**: you can tag tasks with a group, for example Complaints or Mortgages, to see the vote by theme. Groups never show to participants.
- **Exports**: tasks ranked with shares and ranges, and one row per participant.

![Choosing top tasks on a phone](screenshots/top-tasks-vote.png)
![The long neck](screenshots/top-tasks-results.png)

## Usability test

One study, two ways to run it. You write the tasks once, as scenarios with a clear end point.

**Moderated (with Teams).** Run the session on Teams as usual (share the link, record if you want) and keep UX Studio open beside it. The session screen shows the scenario (with a **Copy** button for the Teams chat) and your private facilitator notes. For each task you start and stop a timer, record the outcome (success, succeeded with help, failed, not attempted) and the participant's 1–7 ease rating. Notes are typed and saved with Enter. Start a note with `!` for an issue, `"` for a quote or `+` for a positive, and add a tag if you like.
- **Clock:** start the session clock when you start recording. Every note is stamped with the clock time, so you can jump to the moment in the recording. You can set the clock to line it up when you review a recording later.
- **Saving:** notes are kept in your browser as you type and saved to your sheet every few seconds, so a dropped connection loses nothing.
- **Questionnaire link:** sends the participant to the SUS and your questions. Their answers are attached to the session.
- **Pilots:** sessions work while the study is still a draft.

**On their own (unmoderated).** Participants get the usual study link. For each task they select **Start the task**, which opens your site or prototype in a new tab, and come back to say whether they managed it. People often think they succeeded when they didn't. For stronger evidence, give a task a **check question** that only someone who succeeded could answer. It's shown with the scenario from the start, so participants know what they're looking for, and they answer it when they come back (choices only appear then, so they can't serve as hints):
- **Multiple choice:** scored automatically.
- **Short text:** an answer counts as right when it contains one of your accepted answers. Anything else waits for your ✓ or ✗.

After each task they rate how easy it was (Single Ease Question). After the last one they answer the SUS (both optional).

**Analysis** combines both modes, with a filter to see either one alone:
- Success per task with 95% ranges, success including help, ease ratings, typical times and the SUS with its grade.
- A **findings board**. Tick the session notes that describe the same problem, group them into a finding, and set its severity and a recommendation. Each finding shows how many participants ran into it and who (one square per participant), sorted by reach and severity.
- Exports: tasks, findings, notes and participants.

![Taking notes during a moderated session](screenshots/usability-session.png)
![Usability test results](screenshots/usability-overview.png)
![Grouping session notes into findings](screenshots/usability-findings.png)

## How it works

```mermaid
flowchart LR
    P[Participant's browser] -- "loads the study,<br/>submits answers" --> S
    A[Your browser<br/>admin + analysis] -- "creates studies, reads results<br/>(with your admin key)" --> S
    H[GitHub Pages<br/>index.html] -. serves the page .-> P
    H -. serves the page .-> A
    S[Google Apps Script<br/>Web app] -- "one row per study<br/>one row per response" --> G[(Your Google Sheet)]
```

GitHub Pages can only serve files, so it can't save anything. When a participant submits, the page sends the answers to a Google Apps Script **Web app**, a small program attached to your Google Sheet that runs on Google's servers. The script checks the answers against the study and writes one row per response. When you open the results, the page fetches those rows and does all the analysis in your browser.

| File | What it is |
|---|---|
| `index.html` | The whole app: admin, the three participant experiences, and the analysis. Plain HTML, CSS and JavaScript in one file. |
| `Code.gs` | The backend. You paste it into Apps Script; it isn't run from this repository. |
| `Setup guide.html` | A step-by-step setup guide with checkboxes. Open it in a browser. |

## Setup (about 20 minutes)

The full walkthrough, including what to click on each Google screen, is in **[`Setup guide.html`](Setup%20guide.html)**. In short:

1. **Create a Google Sheet** with a personal Google account. Work-managed Workspace accounts often block the "Anyone" access that participants need.
2. **Extensions → Apps Script**, replace the default code with `Code.gs`, and save.
3. **Run `setup`** once and authorize it. The execution log shows your **admin key**; keep it private.
4. **Deploy → New deployment → Web app**, with *Execute as: Me* and *Who has access: Anyone*. Copy the URL ending in `/exec`. Opening it should show `{"ok":true,"app":"ux-studio",...}`.
5. **Edit `index.html`**: in the *CONFIGURATION* block near the top, replace `PASTE_YOUR_WEB_APP_URL_HERE` (in `<meta name="ux-api-url" content="…">`) with your Web app URL. Edit nothing else: the page's Content Security Policy pins the script by hash, so a modified script won't run.
6. **Publish `index.html`**, for example from a repository of your own on GitHub Pages (*Settings → Pages → Deploy from a branch*). Only that one file needs to be online.
7. Open the page, sign in with your key, create a study, preview it, set it to **Open**, and share the link.

**Updating the backend later:** after pasting a new `Code.gs`, use *Deploy → Manage deployments → Edit → Version: New version*. That keeps the same URL. A *new deployment* gets a new URL, and you'd have to update `index.html`. If the page needs a newer backend, the studies list tells you.

**Coming from Card Sort Studio?** Paste the new `Code.gs`, deploy a new version as above, and replace `index.html`. Existing studies and responses keep working unchanged.

## Security and privacy

UX Studio assumes every participant could be hostile, and was tested that way: script and markup payloads in every field, prototype-pollution keys, wrong-typed and oversized answers, spreadsheet formulas, forged requests to the backend, and floods.

**What a participant can do:** load a study that is *Open* and add one response to it. That's all. They can't read other responses, change a study, reach your spreadsheet or Drive, or touch your GitHub repository. The page has no access to GitHub at all, and GitHub Pages only serves files.

**Backend (`Code.gs`)**
- Moderated usability sessions can only be created or changed with the admin key. A participant's questionnaire link can add answers to one existing session and nothing else.
- Admin actions need the admin key (122 random bits, stored in Script Properties, never in the page). It's accepted only in a POST body, never in a URL, and compared in constant time.
- `@OnlyCurrentDoc` limits the script to the one spreadsheet it's attached to.
- Participants never receive your analysis notes, tree-test correct answers, first-click target areas, or a usability test’s right answers and facilitator notes.
- Each response is **rebuilt field by field** from what the study defines: unknown keys are dropped, ids must exist in the study, numbers are range-checked, text is capped, and keys like `__proto__` are refused.
- JSON cells are prefixed with `~`, and the readable columns are prefixed with `'` when they start with `= + - @`, so nothing a participant types can become a spreadsheet formula.
- Rate limit: 60 responses per study per minute. A participant who hits it is retried automatically after a pause.
- Error messages never echo internal details.

**Page (`index.html`)**
- All participant data is escaped before display. It is also re-validated in the browser when results load, so old or hand-edited rows can't inject anything either.
- A **Content Security Policy** allows only the page's own script (pinned by hash). Even if an injection slipped through, no injected script or event handler could run. Network access is limited to Google's Apps Script hosts.
- Tooltips use a tiny formatter that only knows bold, italics and line breaks. It never parses HTML.
- The admin side refuses to load inside another site's frame (clickjacking), and the page sends no referrer.
- CSV exports neutralise cells starting with `= + - @`, so opening an export in Excel can't run a formula someone typed into a survey.

**What's still up to you**
- **Keep the key private.** It's stored in your browser's local storage after you sign in. Sign out on shared computers. If it ever leaks, run `resetAdminKey` in Apps Script.
- **Your github.io origin is shared.** Every repository under `yourname.github.io` shares one browser origin, and so one local storage. Only host code you trust there, or use a custom domain for UX Studio.
- **Spam is possible on open studies.** Anyone with a link can submit (forged responses can't be told apart from real ones). Set a response cap, close studies when you're done, and use the flags and *Exclude* to clean up.
- **Data location:** responses are stored in Google Sheets. They're anonymous unless your questions ask for identifying information, so don't ask for any. If you run studies for an organization, check its privacy and information-management rules about where research data may be stored.

## Analysis methods

**Card sort**

| Measure | How it's calculated |
|---|---|
| Similarity (card pair) | Participants who put both cards in the same group ÷ participants who sorted both |
| Dendrogram | Agglomerative hierarchical clustering on distance = 1 − similarity. Default average linkage (UPGMA); complete and single linkage also available. |
| Placement (card × category) | Participants who put the card in the category ÷ participants analysed |
| Category agreement | Among the category's users: Σ*r*² ÷ Σ*r*, where *r* is the share of them who placed each card there (1.00 = identical contents) |
| Participant agreement | Mean Jaccard index between this participant's "grouped together" card pairs and each other participant's |

**Tree test**

| Measure | How it's calculated |
|---|---|
| Success | Chose one of the task's correct answers. The 95% range uses the adjusted Wald interval, which stays honest with small samples. |
| Directness | Reached the chosen item without going back up or across (every click was a child of the previous one), among those who didn't skip |
| First click right | The first item clicked is a correct answer or leads to one |
| Outcomes | Direct/indirect success, direct/indirect failure, skipped |

**Top tasks**

| Measure | How it's calculated |
|---|---|
| Share of vote | The task's points ÷ all points. Ranked choices score from *n* points (first) down to 1, where *n* is the number of choices allowed. Unranked choices each score the average, (*n* + 1) ÷ 2. |
| Top tasks | Starting from the most voted, the tasks that together reach 25% of the vote |
| Chosen by | Participants who chose the task at all ÷ participants; 95% range by adjusted Wald |

**Usability test**

| Measure | How it's calculated |
|---|---|
| Success | Completed without help, among those who attempted the task (not-attempted tasks are left out). 95% range by adjusted Wald. Moderated: the outcome you recorded. On their own: “I’ve done it” plus a right answer to the check question, if there is one; “I couldn’t do it” is a failure. |
| Ease (SEQ) | Mean of the 1–7 answers to “Overall, how easy or difficult was this task?”. Around 5.5 is typical; under 5 points to a hard task. |
| Typical time | Geometric mean of the times of successful attempts, which isn’t thrown off by the odd very slow one |
| SUS | As in surveys, with the Sauro–Lewis letter grade (C = 65–71, the average range) |
| Finding reach | Moderated participants with at least one note in the finding ÷ moderated participants analysed |

**First-click and preference tests**

| Measure | How it's calculated |
|---|---|
| First-click success | The click's position (as a % of the image's width and height) falls inside one of the task's correct areas for the image that person saw; 95% range by adjusted Wald |
| Preference share | People who chose the design ÷ people who chose one; 95% range by adjusted Wald. “Larger than chance” means the leader's lower bound is above the runner-up's upper bound (a conservative check). |
| Position check | Share who chose the design shown first, compared with 1 ÷ number of designs |

**Survey**

| Measure | How it's calculated |
|---|---|
| Scale summary | Mean with a 95% range (t distribution), median, top-2 box |
| NPS | % promoters (9–10) − % detractors (0–6), from −100 to +100 |
| SUS | For each person: odd items (answer − 1) + even items (5 − answer), × 2.5, giving 0–100. 68 is the commonly cited average. Incomplete SUS answers aren't scored. |
| Cross-tab | Column percentages: the share of each group who gave each answer |

**Quality flags** (hints, not verdicts):
- **Card sort**: very fast, one big group, mostly single cards, low agreement, many "not sure"
- **Tree test**: very fast, skipped most tasks
- **Survey**: very fast, the same answer to all 10 SUS statements or across a matrix of 6+ rows
- **Top tasks**: very fast (under 25 seconds for a long list), chose nothing
- **Usability test** (on their own): very fast, gave up on most tasks, the same answer to all 10 SUS statements

**How many participants?**
- **Top tasks**: the top settles with about 100 people; for a stable middle, several hundred (big public sites usually gather 400 or more)
- **Card sort**: around 15 for open sorts, 10 or more for closed sorts
- **Tree test**: 30 to 50 for dependable success rates; read the ranges, not just the percentages
- **Usability test**: about 5 moderated participants per round to find most big problems, then fix and test again; 20 or more for dependable success rates and SUS
- **Survey**: depends on what you need to compare; small groups make percentages swing

## Limits

- Built for tens to a few hundred responses per study. The analysis runs in the browser, and Apps Script quotas are generous for this volume.
- One admin (one key). There are no separate user accounts.
- Participant pages are in English and French. The admin side is too: use the **Français / English** button in the header. Study content (titles, cards, tree items, questions) shows in the admin language when the study has it; CSV column headers stay in English so spreadsheet formulas don't break.
- To add a language: participant strings live in the `T` object in `index.html`, and admin strings in the `FR` dictionary (keyed by the English text).
- **No screen or video recording**: record moderated sessions in Teams. For unmoderated usability tests, UX Studio can't see what people do on your site, because browsers don't let one site watch another. It relies on what participants report and on check questions. First-click tests work on screenshots instead.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Blank page; the console mentions "Content Security Policy" | The script in `index.html` was modified. Only the two `ux-…` meta lines may be edited. If you changed the code on purpose, replace the `sha256-…` value in the policy with the one Chrome prints in that console error. |
| "Could not reach the server" or "unexpected reply" | The `ux-api-url` URL must end in `/exec`, and the deployment must allow *Anyone*. Open the URL in a browser to test it. |
| "Your Google Apps Script is out of date" | Paste the latest `Code.gs` and deploy a **new version** of the existing deployment. |
| "That key was not accepted" | Run `showAdminKey` in Apps Script and copy it again. Use `resetAdminKey` if it ever leaks. |
| Participants see "This activity isn't open yet" | The study is a draft. Set it to **Open** and save. |
| Links start with `file:///` | You're using a local copy. Copy participant links from the published page. |

## License

[MIT](LICENSE). You're free to use, adapt and share it, including for work, as long as the copyright notice stays with the code.

Created by David Pepin.
