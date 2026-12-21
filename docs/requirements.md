# Master Project Requirements
## Independent TOEFL ITP Level 1 Learning & Simulation Application

**Document status:** Initial approved specification  
**Version:** 1.0  
**Project type:** Educational web application  
**Primary platform:** Web browser  
**Deployment target:** GitHub Pages  
**Architecture:** Static, client-side application

---

## 1. Project Overview

### 1.1 Project Purpose

The project aims to develop an interactive web application that helps students prepare for the TOEFL ITP Level 1 examination through structured practice activities and realistic examination simulations.

The application is initially being developed as a personal educational project to help the developer's sister improve her English proficiency. It is also intended to be useful to other people who want to support their loved ones in learning English.

The project should therefore prioritize accessibility, usability, educational value, and the ability to expand its learning materials over time.

### 1.2 Project Vision

To provide an accessible, friendly, and structured TOEFL ITP preparation experience that combines realistic examination simulation with meaningful learning and performance feedback.

### 1.3 Core Objectives

1. Provide a realistic TOEFL ITP Level 1 examination simulation.
2. Offer flexible practice activities for different English skills and topics.
3. Help learners identify their strengths and weaknesses.
4. Track learning progress and examination performance over time.
5. Provide explanations and learning points for practice questions.
6. Support progressive expansion of the question bank.
7. Allow learners to preserve, export, and restore their learning data.
8. Make the application easy to maintain and extend.

### 1.4 Target Users

The primary target users are students preparing for TOEFL ITP Level 1 examinations, particularly learners who want to improve their English skills through independent study.

The interface and learning materials should be understandable to students with varying levels of English proficiency.

### 1.5 Product Priorities

The development priorities, in order, are:

1. Educational effectiveness.
2. Reliable examination simulation.
3. Clear and intuitive user experience.
4. Accurate performance tracking.
5. Maintainable and expandable architecture.
6. Responsive design and accessibility.

---

## 2. Examination Standard

The application follows the structure of the TOEFL ITP Level 1 examination.

### 2.1 Examination Sections

| Section | Questions | Duration |
|---|---:|---:|
| Listening Comprehension | 50 | 35 minutes |
| Structure and Written Expression | 40 | 25 minutes |
| Reading Comprehension | 50 | 55 minutes |
| **Total** | **140** | **115 minutes** |

The application should distinguish between the two components of the second section:

- Structure: sentence completion.
- Written Expression: error identification.

### 2.2 Scoring Reference

The TOEFL ITP Level 1 scaled-score ranges are:

| Section | Scaled-score range |
|---|---:|
| Listening Comprehension | 31–68 |
| Structure and Written Expression | 31–68 |
| Reading Comprehension | 31–67 |
| Total score | 310–677 |

The application must initially calculate and display raw scores.

Scaled-score conversion is a deferred feature. It must only be implemented when a suitable, verified conversion reference is available. The application must never invent conversion values or present raw scores as official TOEFL ITP scores.

### 2.3 Examination Integrity

The application should reproduce the examination experience as closely as reasonably possible within a browser-based learning application.

However, all examination results and performance assessments must be identified as unofficial.

---

## 3. Application Scope

The application consists of six primary navigation areas:

1. Dashboard
2. Full Test Simulation
3. Practice Center
4. My Progress
5. Test History
6. Settings

### 3.1 Dashboard

The dashboard serves as the learner's main landing page.

Required elements:

- Welcome panel with motivational greeting.
- Quick access to Full Test Simulation.
- Quick access to Practice Center.
- Overall learning progress.
- Section performance overview.
- Recent learning activities.
- Recommended practice based on demonstrated weaknesses.

For new learners, the dashboard must display meaningful empty states with introductory guidance and suggested first activities.

It should not display misleading empty charts or imply that the learner has failed to make progress.

### 3.2 Full Test Simulation

This module provides realistic examination experiences.

It consists of three stages:

**A. Test Selection**

Users can select:

- Full Test: all three examination sections.
- Section Test: one complete examination section.

The selection page must display:

- Examination type.
- Number of available questions.
- Required question count.
- Examination duration.
- Availability status.

A Full Test must only be enabled when all 140 approved questions are available for the selected test set.

A Section Test must only be enabled when the selected section has its complete required question set.

Incomplete question sets must never be presented as complete standard examinations.

**B. Test Instructions**

Before starting an examination, display:

- Selected examination type.
- Section information.
- Number of questions.
- Time allocation.
- Examination rules.
- Audio requirements, where applicable.
- Confirmation that the learner is ready to begin.

**C. Examination Interface**

The examination interface must use a professional, minimal design.

Required elements:

- Examination header.
- Current section indicator.
- Countdown timer.
- Question number.
- Question content.
- Answer options.
- Question navigator.
- Answered/unanswered status.
- Flagged-question status.
- Submit control.

Examination rules:

1. Users can navigate between questions within the active section.
2. Users can change answers until the section is submitted.
3. Users can flag questions for later review.
4. Unanswered questions remain unanswered.
5. The timer must count down continuously.
6. When the timer expires, the section is automatically submitted.
7. A submitted section cannot be reopened.
8. A Full Test proceeds through its sections in the correct order.
9. Examination progress must be saved to support recovery after interruption.

**Listening Examination Rules**

In examination mode:

- Audio recordings must not have replay functionality.
- Users must not be able to seek through recordings.
- Transcripts must not be displayed.
- Listening content must behave as examination material rather than a learning resource.

In Practice Mode, audio replay and transcript access are permitted.

**D. Examination Results**

After submission, display:

- Number of correct answers.
- Number of incorrect answers.
- Number of unanswered questions.
- Raw score.
- Accuracy percentage.
- Time spent.
- Section-level performance.
- Answer review.
- Explanations and learning points.
- Recommended follow-up practice.

Scaled scores may only appear when verified conversion data has been implemented.

All results must be labeled unofficial.

### 3.3 Practice Center

The Practice Center provides flexible learning activities.

It must support four practice modes.

**A. Topic-Based Practice**

Users select a section and a specific topic.

Examples:

- Subject-verb agreement.
- Verb tenses.
- Error identification.
- Main idea.
- Vocabulary in context.
- Listening comprehension.

**B. Random Practice**

The application selects questions randomly from the approved question bank according to the user's selected filters.

**C. Weakness-Based Practice**

The application recommends questions based on the learner's historical performance.

Recommendations must be based on sufficient evidence, not merely one incorrect answer.

A topic should generally require at least five answered questions before it is considered for weakness classification.

Repeated weaknesses across multiple sessions should receive higher priority.

**D. Custom Practice**

Users can configure:

- Examination section.
- Topics.
- Difficulty.
- Number of questions.
- Optional time limit.

**Practice Experience**

Practice sessions must support:

- Immediate answer feedback.
- Correct-answer identification.
- Detailed explanations.
- Learning points.
- Listening audio replay.
- Listening transcript access.
- Session summaries.
- Performance tracking.
- Suggested follow-up activities.

Practice accuracy bands are internal educational guidelines, not official ETS classifications:

| Accuracy | Suggested learning direction |
|---|---|
| Below 50% | Review fundamentals |
| 50–69% | Focused practice |
| 70–84% | Intermediate practice |
| 85–94% | Advanced practice |
| 95–100% | Maintain proficiency |

These thresholds should be configurable in the future.

### 3.4 My Progress

This page provides an overview of the learner's development.

Required indicators:

- Overall accuracy.
- Total questions answered.
- Total practice sessions.
- Examination attempts.
- Learning time.
- Section-level performance.
- Topic-level strengths and weaknesses.
- Performance trends over time.
- Recommended learning priorities.

The application should distinguish between Practice Mode and Examination Mode when displaying performance comparisons.

### 3.5 Test History

This page records completed and interrupted examination attempts.

Each record should contain:

- Attempt date.
- Examination type.
- Duration.
- Completion status.
- Raw score.
- Accuracy.
- Section-level results.

Users should be able to open completed attempts and review their answers.

Historical attempts must preserve the question content and answer keys used at the time of the attempt, even if the question bank is subsequently updated.

### 3.6 Settings

The settings page should include:

**Appearance**
- Light theme.
- Dark theme.
- System theme preference.

**Examination Preferences**
- Default examination mode.
- Submit confirmation preference.
- Optional sound effects and notifications.

**Learning Preferences**
- Default difficulty.
- Default practice question count.
- Explanation display preferences.

**Data Management**
- View local data information.
- Export learning data.
- Import previously exported data.
- Reset learning progress with explicit confirmation.

**About**
- Application name and version.
- Project information.
- Independent-project disclaimer.
- ETS trademark disclaimer.

---

## 4. User Interface and Visual Design

### 4.1 Overall Design Direction

The application will use a hybrid visual design.

The Dashboard and learning pages should combine:

- Modern Academic design.
- Friendly Learning design.

The actual examination interface should use:

- Professional Examination design.

### 4.2 Dashboard and Learning Interface

Visual characteristics:

- Clean, modern layout.
- Friendly illustrations.
- Rounded cards.
- Clear progress indicators.
- Readable typography.
- Balanced use of whitespace.
- Accessible color contrast.

Proposed color palette:

| Color | Hex |
|---|---|
| Navy | `#183153` |
| Blue | `#3B82F6` |
| Warm Yellow | `#F4B942` |
| Teal | `#2A9D8F` |
| Background | `#F7F9FC` |

Use Inter or a similar sans-serif typeface.

### 4.3 Examination Interface

The examination interface must be visually distinct from the dashboard.

Characteristics:

- White or light-gray background.
- Minimal decoration.
- Clear typography.
- Prominent countdown timer.
- Clearly visible question navigation.
- Distinct answered, unanswered, and flagged states.
- Minimal distractions.

### 4.4 Shared Design System

Both interfaces must share:

- Design tokens.
- Typography.
- Branding.
- Core interaction patterns.
- Consistent component behavior.

### 4.5 Responsive Design

The application must support:

- Desktop computers.
- Tablets.
- Mobile phones.

The examination interface should prioritize readability and usability even on smaller screens.

---

## 5. Question Bank and Learning Content

### 5.1 Content Format

Question content must be stored in JSON files.

Questions must be independent of the UI components so that the same question can be reused across Practice Mode, Section Test, and Full Test.

### 5.2 Initial Question Bank

The initial target is 60 questions.

| Category | Initial target |
|---|---:|
| Listening | 15 |
| Structure | 15 |
| Written Expression | 15 |
| Reading | 15 |
| **Total** | **60** |

These questions are for prototype development and testing. They are not sufficient to constitute a complete TOEFL ITP Level 1 examination.

### 5.3 Content Development Workflow

Content will be generated through a hybrid process:

1. AI-assisted question generation.
2. Automated structural validation.
3. Human review of language, accuracy, and ambiguity.
4. Approval.
5. Publication in the production question bank.

Only approved content may be loaded into the application.

### 5.4 Content Organization

Draft and reviewed content must remain outside the production source directory.

Proposed structure:

```text
content/
├── drafts/
│   ├── listening/
│   ├── structure/
│   ├── written-expression/
│   └── reading/
└── reviewed/
    ├── listening/
    ├── structure/
    ├── written-expression/
    └── reading/
```

Approved production content belongs under:

```text
src/data/questions/approved/
```

The application must never load draft or unapproved questions.

### 5.5 Question Metadata

Each question should include:

- Unique ID.
- Examination section (`examSection`).
- Learning category (`category`).
- Topic.
- Difficulty.
- Question type.
- Question content.
- Answer options or ordered `sentenceParts`.
- Correct answer.
- Explanation.
- Learning point.
- Tags.
- Approval status.
- Version.
- Creation and update metadata where appropriate.

Difficulty labels are internal learning classifications and must not be represented as official ETS difficulty levels.

### 5.6 Section-Specific Requirements

**Listening**

- Support short conversations, longer conversations, and talks or lectures.
- Support multiple questions referencing the same audio recording.
- Store audio metadata separately.
- Store transcripts separately from visible examination content.

**Structure**

- Support sentence-completion questions.
- Provide four answer options.
- Identify one correct answer.

**Written Expression**

- Support error-identification questions.
- Present ordered `sentenceParts` as selectable elements.
- Require exactly one erroneous segment per question.

**Reading**

- Support passages with multiple associated questions.
- Store passage content separately.
- Reference passages using stable IDs.

### 5.7 Validation

Automated question validation must check:

- Unique question IDs.
- Valid sections and topics.
- Valid difficulty values.
- Correct question formats.
- Exactly four options where required.
- Correct-answer validity.
- Required explanations and learning points.
- Valid passage and audio references.
- Duplicate question IDs.
- Approved status.

Human review remains mandatory. Automated validation cannot guarantee that a question is linguistically correct, unambiguous, or educationally appropriate.

The project should provide a validation command:

```bash
npm run validate:questions
```

### 5.8 Test Sets

Test sets must be defined using explicit manifests containing:

- Test-set ID.
- Test type.
- Section information.
- Required question count.
- Duration.
- Explicit question IDs.
- Manifest version.
- A description.

Question IDs must not be duplicated within the same test set.

Practice manifests may contain smaller, customizable sets. They use the same section-based
question-ID structure but are always classified as `practice`, never as a standard examination.
The initial 60-question target is 15 questions per learning category and is not sufficient for a
standard Section Test or Full Test.

---

## 6. Data Storage and Management

### 6.1 Storage Architecture

The application will operate without a backend in its initial release.

Use:

- IndexedDB for learning records and examination data.
- IndexedDB for authoritative learning preferences such as default difficulty and practice question count.
- LocalStorage only for lightweight interface preferences such as theme and sidebar state.

Use the lightweight `idb` library to simplify IndexedDB operations.

### 6.2 Data Entities

The database should support:

- User settings.
- Examination attempts.
- Question responses.
- Results.
- Question snapshots.

### 6.3 Examination Recovery

Interrupted examinations must be recoverable.

Save:

- Attempt ID.
- Selected question IDs and their order.
- Current section.
- Current question.
- Selected answers.
- Flagged questions.
- Examination status.
- Start timestamp.
- Section deadline timestamp.

The application must calculate remaining time using the saved deadline rather than relying solely on a stored remaining-seconds value.

On recovery:

1. Load the saved attempt.
2. Restore its examination state.
3. Calculate the remaining time.
4. Resume if time remains.
5. Automatically submit if the deadline has passed.

Submitted sections must remain locked.

### 6.4 Historical Data Integrity

The application must preserve question snapshots associated with completed attempts.

Changing a question in the current question bank must not modify the historical record of an earlier examination.

When an attempt starts, randomly select eligible approved questions, prevent duplicate question IDs within the attempt, and save the selected question IDs and order. Preserve question and shared-content snapshots for historical review; later edits to questions, passages, or audio metadata must not change completed attempts.

### 6.5 Backup and Restore

Users must be able to:

- Export learning data into JSON.
- Import previously exported JSON.
- Validate imported data before applying it.
- Import new records by unique ID and skip records identical to existing records.
- Present conflicting records to the user for resolution.
- Preserve existing records by default; replace them only when the user explicitly chooses to do so.
- Roll back a failed import without corrupting existing data or leaving a partial import.
- Receive clear feedback when import or export fails.

### 6.6 Data Limitations

All user data is stored locally in the browser.

Therefore:

- Data is browser- and device-specific.
- Automatic cross-device synchronization is not supported.
- Clearing browser data may remove learning records.
- Users should be encouraged to export backups periodically.

Cloud synchronization and user accounts are outside the initial project scope.

---

## 7. Scoring and Analytics

### 7.1 Initial Scoring Model

The initial application must calculate raw scores.

For each session, calculate:

- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Raw score.
- Accuracy percentage.
- Attempted accuracy percentage.
- Section performance.
- Topic performance.
- Average response time where applicable.

Formulas:

**Accuracy**

`(Correct Answers / Total Questions) × 100`

**Attempted Accuracy**

`(Correct Answers / (Correct Answers + Incorrect Answers)) × 100`

Unanswered questions must not be treated as incorrect in the stored response data.

### 7.2 Scaled Scores

Scaled-score conversion is deferred until verified conversion data is available.

The application must keep raw scores separate from any future estimated scaled scores.

The TOEFL ITP Level 1 total scaled-score calculation uses the three section scaled scores:

`Total Score = ((Listening + Structure + Reading) / 3) × 10`

This formula must only be used after valid section conversion values have been obtained.

### 7.3 Analytics

Analytics should support:

- Overall performance.
- Section-level accuracy.
- Topic-level accuracy.
- Performance trends.
- Learning activity over time.
- First-attempt versus recent-attempt comparisons.
- Practice versus examination comparisons.

Weakness recommendations must use sufficient historical data.

---

## 8. Technical Architecture

### 8.1 Technology Stack

| Area | Technology |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 |
| Programming language | Vanilla JavaScript |
| Module system | ES Modules |
| Build tool | Vite |
| Content format | JSON |
| Database | IndexedDB |
| IndexedDB helper | idb |
| Interface preferences | LocalStorage |
| Charts | Chart.js, if needed |
| Unit testing | Vitest |
| Code quality | ESLint |
| Formatting | Prettier |
| Version control | Git |
| Repository hosting | GitHub |
| Deployment | GitHub Pages |
| Automation | GitHub Actions |

The project should not introduce a frontend framework such as React during the initial implementation.

### 8.2 Architecture Principles

1. Keep the application modular.
2. Separate UI, business logic, services, and data.
3. Avoid hardcoding question content inside UI components.
4. Load only approved question data.
5. Separate practice and examination logic.
6. Keep raw scoring separate from scaled-score conversion.
7. Use dedicated database services and repositories.
8. Preserve examination state and historical records.
9. Write tests for critical business logic.
10. Avoid unnecessary dependencies and overengineering.

### 8.3 Proposed Project Structure

```text
toefl-itp-simulation/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── eslint.config.js
├── .prettierrc
├── .gitignore
├── README.md
├── CHANGELOG.md
│
├── .github/
│   ├── copilot-instructions.md
│   └── workflows/
│       └── deploy.yml
│
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   ├── question-schema.md
│   ├── database-schema.md
│   ├── scoring-rules.md
│   ├── development-workflow.md
│   └── testing-strategy.md
│
├── content/
│   ├── drafts/
│   └── reviewed/
│
├── public/
│   └── assets/
│       ├── images/
│       ├── audio/
│       │   └── listening/
│       └── fonts/
│
├── src/
│   ├── main.js
│   ├── App.js
│   │
│   ├── styles/
│   │   ├── main.css
│   │   ├── variables.css
│   │   ├── reset.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   └── responsive.css
│   │
│   ├── components/
│   │   ├── Sidebar.js
│   │   ├── Header.js
│   │   ├── Modal.js
│   │   ├── Button.js
│   │   ├── Card.js
│   │   ├── ProgressBar.js
│   │   ├── Timer.js
│   │   ├── QuestionCard.js
│   │   ├── QuestionNavigator.js
│   │   └── AudioPlayer.js
│   │
│   ├── pages/
│   │   ├── Dashboard.js
│   │   ├── TestSelection.js
│   │   ├── TestInstructions.js
│   │   ├── TestInterface.js
│   │   ├── PracticeCenter.js
│   │   ├── PracticeInterface.js
│   │   ├── Results.js
│   │   ├── Progress.js
│   │   ├── History.js
│   │   └── Settings.js
│   │
│   ├── engines/
│   │   ├── TestEngine.js
│   │   ├── PracticeEngine.js
│   │   ├── ScoringEngine.js
│   │   ├── AnalyticsEngine.js
│   │   └── RecommendationEngine.js
│   │
│   ├── services/
│   │   ├── QuestionService.js
│   │   ├── AttemptService.js
│   │   ├── ResultsService.js
│   │   ├── ExportService.js
│   │   └── AudioService.js
│   │
│   ├── database/
│   │   ├── DatabaseService.js
│   │   ├── database-schema.js
│   │   └── repositories/
│   │       ├── AttemptRepository.js
│   │       ├── ResponseRepository.js
│   │       ├── ResultsRepository.js
│   │       ├── SnapshotRepository.js
│   │       └── SettingsRepository.js
│   │
│   ├── data/
│   │   ├── questions/
│   │   │   ├── approved/
│   │   │   └── question-bank.json
│   │   ├── passages/
│   │   ├── test-sets/
│   │   └── configurations/
│   │
│   ├── router/
│   │   └── Router.js
│   │
│   └── utils/
│       ├── constants.js
│       ├── helpers.js
│       ├── dateUtils.js
│       └── formatters.js
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
│
└── scripts/
    └── validate-questions.js
```

This structure is a baseline, not a requirement to create every file immediately. Add files as implementation needs arise.

### 8.4 Static Application Limitations

Because the initial application is entirely client-side:

- Question data and answer keys bundled into the application can be inspected by users.
- The interface can hide answers during an examination, but cannot guarantee answer-key secrecy.
- There is no server-side account system.
- There is no automatic cloud synchronization.
- Browser storage can be lost or unavailable.

These limitations must be handled honestly and should not be hidden behind misleading security or reliability claims.

---

## 9. Development Roadmap

Development will proceed in eight controlled phases.

### Phase 1 — Project Foundation

Deliverables:

- Initialize Vite and npm.
- Configure project structure.
- Configure CSS design tokens.
- Create responsive base layout.
- Configure ESLint and Prettier.
- Configure Git repository basics.

Acceptance criteria:

- Project runs locally.
- Production build succeeds.
- Base layout is responsive.
- Design tokens are centralized.
- Code quality tools run successfully.

### Phase 2 — Dashboard and Navigation

Deliverables:

- Sidebar and header.
- Dashboard.
- Main navigation.
- Page routing.
- Responsive navigation.
- New-user empty states.

Acceptance criteria:

- All six navigation areas can be accessed.
- Navigation works on desktop and mobile.
- Dashboard displays meaningful initial states.
- No placeholder navigation links are presented as completed features.

### Phase 3 — Question Bank and Data Foundation

Deliverables:

- JSON question structure.
- Question-loading service.
- Passage and audio references.
- Automated question validation.
- IndexedDB initialization.
- Initial sample questions.

Acceptance criteria:

- Approved questions load successfully.
- Draft questions cannot enter production.
- Question validation catches structural errors.
- IndexedDB can save and retrieve records.
- Sample content renders correctly.

### Phase 4 — Practice Center

Deliverables:

- Four practice modes.
- Question rendering.
- Answer submission.
- Immediate feedback.
- Explanations and learning points.
- Audio replay and transcripts.
- Practice summaries.

Acceptance criteria:

- All four modes work.
- Correct and incorrect answers are evaluated accurately.
- Practice records are saved.
- Audio functionality works.
- Practice sessions generate meaningful summaries.

### Phase 5 — Full Test Simulation

Deliverables:

- Test selection.
- Test instructions.
- Examination interface.
- Section timers.
- Question navigation.
- Flagging.
- Section transitions.
- Automatic submission.
- Interruption recovery.

Acceptance criteria:

- Complete and incomplete test sets are distinguished correctly.
- Timer behavior is reliable.
- Submitted sections cannot be reopened.
- Answers and flags persist.
- Expired examinations are automatically submitted.
- Interrupted examinations can be recovered when saved data remains available.

### Phase 6 — Scoring and Results

Deliverables:

- Raw scoring engine.
- Results page.
- Answer review.
- Historical snapshots.
- Examination history.

Acceptance criteria:

- Raw scores are accurate.
- Unanswered questions are handled correctly.
- Historical attempts remain unchanged after question revisions.
- Results are clearly labeled unofficial.

### Phase 7 — Analytics and Settings

Deliverables:

- Progress dashboard.
- Performance charts.
- Weakness detection.
- Recommendations.
- Settings.
- Data export/import.

Acceptance criteria:

- Analytics use stored historical records.
- Weakness recommendations respect minimum data thresholds.
- Practice and examination performance can be distinguished.
- Exported data can be restored successfully.
- Destructive actions require confirmation.

### Phase 8 — Quality Assurance and Deployment

Deliverables:

- Unit and integration testing.
- Accessibility checks.
- Responsive testing.
- GitHub Actions workflow.
- GitHub Pages deployment.
- README and release documentation.

Acceptance criteria:

- All automated checks pass.
- Production build succeeds.
- Deployed application loads correctly.
- Navigation and assets work under the GitHub Pages repository path.
- Audio and IndexedDB functionality are tested on the deployed HTTPS site.
- README contains installation, usage, limitations, and disclaimer information.

---

## 10. Testing Strategy

### 10.1 Unit Testing

Use Vitest for:

- Question validation.
- Answer evaluation.
- Raw score calculation.
- Timer calculations.
- Remaining-time calculations.
- Recommendation logic.
- Data transformation.

### 10.2 Integration Testing

Test:

- Question loading.
- IndexedDB operations.
- Completing a practice session.
- Saving examination progress.
- Recovering an interrupted examination.
- Submitting and locking a section.
- Exporting and importing data.

### 10.3 Manual and UI Testing

Verify:

- Desktop and mobile layouts.
- Navigation.
- Question rendering.
- Audio playback restrictions.
- Timer behavior.
- Question navigator states.
- Confirmation dialogs.
- Keyboard navigation.
- Readability and color contrast.

Playwright may be introduced later for browser-based end-to-end testing.

### 10.4 Quality Gate

Code generation alone does not mean a phase is complete.

A phase can only be considered complete after:

1. Implementation is finished.
2. Automated tests pass.
3. Production build succeeds.
4. Relevant manual checks pass.
5. Acceptance criteria are satisfied.
6. Known limitations are documented.

---

## 11. Git and Deployment Workflow

### 11.1 Branching

- `main`: stable, tested application.
- `feature/...`: optional branches for larger features.

### 11.2 Commit Convention

Use descriptive commit prefixes:

- `feat:`
- `fix:`
- `docs:`
- `test:`
- `refactor:`
- `style:`
- `chore:`

Maintain a `CHANGELOG.md` to document meaningful changes.

### 11.3 Continuous Integration

GitHub Actions should perform:

1. Install dependencies.
2. Run ESLint.
3. Validate the question bank.
4. Run Vitest.
5. Build the production application.
6. Deploy to GitHub Pages only after required checks pass.

The deployment workflow should be maintained under:

```text
.github/workflows/deploy.yml
```

### 11.4 GitHub Pages Considerations

- Configure Vite's base path for the repository name.
- Use Vite-managed or relative asset paths.
- Ensure client-side routing works with GitHub Pages.
- Verify audio, images, and fonts after deployment.
- Test IndexedDB on the deployed HTTPS application.

---

## 12. GitHub Copilot Development Guidelines

GitHub Copilot should act as an implementation assistant, not as the authority that changes project requirements.

It must:

1. Follow this requirements document.
2. Follow the approved architecture.
3. Use Vanilla JavaScript ES Modules.
4. Separate application logic, UI components, services, and content.
5. Never hardcode question content inside UI components.
6. Load only approved questions.
7. Use the database service for IndexedDB operations.
8. Keep raw scoring separate from scaled-score conversion.
9. Preserve examination state and historical records.
10. Write tests for critical business logic.
11. Maintain accessibility and responsive design.
12. Avoid introducing dependencies without justification.
13. Avoid changing the architecture without explaining the reason.
14. Never remove existing functionality merely to make tests pass.
15. Never claim a feature is complete without verifying its acceptance criteria.

Implementation must proceed phase by phase. Do not begin the next phase until the current phase's acceptance criteria are satisfied.

---

## 13. Legal and Content Disclaimer

The application must display the following disclaimer in its About section and README.

> **Disclaimer**
>
> This is an independent educational project developed for English language learning and TOEFL ITP preparation. It is not affiliated with, endorsed by, or sponsored by Educational Testing Service (ETS).
>
> TOEFL and TOEFL ITP are trademarks of ETS. All trademarks belong to their respective owners.
>
> This application provides unofficial practice questions and estimated performance assessments. Its questions, scoring estimates, and learning materials do not represent official ETS examination content or official TOEFL ITP scores.

### Content Requirements

- Do not use the ETS logo.
- Do not reproduce copyrighted ETS examination questions, passages, or audio without permission.
- Generate or create original learning materials.
- Do not imply that the application is an official TOEFL product.
- Clearly distinguish unofficial practice results from official examination scores.

### Licensing Requirements

- Application source code is licensed under the MIT License.
- Original educational content is licensed under CC BY 4.0.
- Audio recordings and illustrations must carry their own licenses and attribution metadata.
- Third-party materials retain their respective licenses.
- Store attribution and licensing metadata with independently licensed content items.
- Do not apply project licenses to content the project does not have rights to license.

### Database Migration Requirements

- Use versioned IndexedDB migrations from the beginning.
- Increment the database version only when its structure changes.
- Preserve existing learner data during migrations.
- Test migrations against previous database versions.
- Never silently reset the database after an upgrade failure.

---

## 14. Features Outside the Initial Scope

The following are intentionally deferred:

- User accounts and authentication.
- Cloud-based data storage.
- Automatic cross-device synchronization.
- Backend services and APIs.
- Official ETS examination content.
- Verified scaled-score conversion until appropriate reference data is available.
- Social features, leaderboards, and public user profiles.
- Paid subscriptions or monetization.

These features may be considered in future versions without compromising the initial architecture.

---

## 15. Definition of Project Success

The initial project will be considered successful when:

1. The application is accessible through GitHub Pages.
2. Learners can complete practice sessions.
3. Learners can complete valid Section Tests and Full Tests when sufficient approved questions are available.
4. Examination timers and submission rules work reliably.
5. Learning and examination records are preserved locally.
6. Learners can review their answers and explanations.
7. Progress analytics provide meaningful insights.
8. Learning data can be exported and restored.
9. The application works across desktop, tablet, and mobile screens.
10. The codebase is maintainable and can support future content expansion.

**The most important measure of success is whether the application genuinely helps learners improve their English proficiency—not simply whether all planned features have been implemented.**

---

## 16. Document Maintenance

This document is the primary reference for project requirements.

When requirements change:

1. Update this document first.
2. Record significant changes in the changelog.
3. Review affected architecture and implementation documents.
4. Update Copilot instructions or phase prompts when necessary.
5. Verify that existing features remain compatible with the revised requirements.

The document should evolve with the project, but changes must be deliberate and documented.

**End of Master Project Requirements — Version 1.0**