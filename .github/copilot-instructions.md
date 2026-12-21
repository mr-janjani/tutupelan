# GitHub Copilot Project Instructions

**Filename:** `.github/copilot-instructions.md`  
**Document title:** GitHub Copilot Project Instructions  
**Version:** 1.0  
**Status:** Project Specification

These instructions define how GitHub Copilot should assist with the development of the TOEFL ITP Learning and Simulation application.

They apply to all development tasks within this repository. Follow them together with the project's documentation and existing implementation.

---

## 1. Project Overview

This project is an independent educational web application for learning English and preparing for the TOEFL ITP Level 1 examination.

It provides two primary learning experiences:

1. **Practice Mode:** Flexible learning sessions with immediate feedback, explanations, and learning recommendations.
2. **Full Test Simulation:** A structured examination experience that follows the TOEFL ITP Level 1 section format, timing, and navigation rules.

The application is initially developed as a personal educational project, with the intention of making it useful to other learners as well.

### Primary objectives

- Help learners improve their English proficiency.
- Provide structured TOEFL ITP Level 1 preparation.
- Offer realistic examination simulations.
- Track learning progress and identify areas for improvement.
- Preserve examination attempts and learning history reliably.

Prioritize educational correctness, maintainability, and user experience over unnecessary technical complexity.

---

## 2. Documentation and Decision Authority

Before implementing a feature, consult the relevant documentation in `docs/`.

| Document | Primary reference |
|---|---|
| `docs/requirements.md` | Product scope, functionality, and user experience |
| `docs/architecture.md` | Application architecture and folder structure |
| `docs/question-schema.md` | Question bank format, content lifecycle, and validation |
| `docs/database-schema.md` | Data entities, IndexedDB, and persistence |
| `docs/scoring-rules.md` | Raw scoring, analytics, and recommendations |
| `docs/development-workflow.md` | Development process, Git, and deployment |
| `docs/testing-strategy.md` | Testing requirements and acceptance criteria |

### Rules

- Treat approved project documentation as the primary source of truth.
- Follow existing implementation patterns when they are consistent with the specifications.
- Do not silently change an approved requirement or architecture decision.
- If two specifications appear inconsistent, identify the conflict and ask for clarification before implementing the affected behavior.
- If a required detail is not specified, explain the assumption and seek approval when it materially affects architecture, data integrity, or examination behavior.
- Update the relevant documentation when an approved implementation changes a documented decision.

Do not create new architectural rules simply because they are convenient for a particular implementation.

---

## 3. Technology and Architecture Constraints

Use the approved technology stack:

- HTML5.
- CSS3.
- Vanilla JavaScript with ES Modules.
- Vite.
- JSON for question and configuration data.
- IndexedDB for primary application data.
- `idb` for IndexedDB operations.
- LocalStorage for lightweight preferences.
- Vitest for unit and integration testing.
- ESLint for code quality.
- Prettier for formatting.
- Git and GitHub for version control.
- GitHub Actions for CI/CD.
- GitHub Pages for static hosting.

### Important constraints

1. Do not introduce React, Vue, Angular, or another frontend framework without explicit approval.
2. Do not introduce a backend or server-side architecture into the MVP.
3. Do not add dependencies without explaining their purpose and obtaining approval.
4. Use JavaScript ES Modules and maintain a modular structure.
5. Keep the implementation compatible with static hosting on GitHub Pages.
6. Use hash-based routing unless the architecture is explicitly revised.
7. Do not assume that server-side capabilities are available.

Keep the architecture simple and avoid overengineering.

---

## 4. Code Organization and Responsibilities

Follow the established repository structure.

The application architecture has five explicit areas: Presentation, Application Logic, Domain Logic, Data Access, and Content. Business rules must not be embedded in UI components.

Use the following module responsibilities as a guide:

| Directory | Responsibility |
|---|---|
| `src/app/` | Application workflows and coordination |
| `src/components/` | Reusable UI components |
| `src/pages/` | Page-level UI and page composition |
| `src/domain/` | Core business rules and calculations |
| `src/services/` | Application services and orchestration |
| `src/database/` | Database initialization and repositories |
| `src/data/` | Approved question bank and configuration data |
| `src/router/` | Application navigation and routing |
| `src/utils/` | Shared utility functions |
| `src/styles/` | Global styles, design tokens, and responsive rules |
| `tests/` | Automated tests and fixtures |
| `scripts/` | Development and validation scripts |
| `content/drafts/` | Unapproved question content |
| `content/reviewed/` | Reviewed but not yet production-approved content |

### Separation of responsibilities

- UI components should display information and handle user interactions.
- Business rules should live in the appropriate engines or services.
- Database access should go through the database layer.
- Question content must remain separate from presentation logic.
- Shared calculations should not be duplicated across pages or components.
- Reuse existing modules before creating new implementations of the same functionality.

Do not place all application logic inside `App.js`, a page component, or a single large file.

### File creation

- Create files only when they serve a clear responsibility.
- Use descriptive and consistent filenames.
- Avoid unnecessary abstraction layers.
- Avoid empty placeholder files.
- Do not reorganize the entire repository for a small feature.

---

## 5. JavaScript Coding Guidelines

Write readable, maintainable JavaScript.

### General conventions

- Use ES Module `import` and `export`.
- Prefer `const` and use `let` when reassignment is necessary.
- Avoid `var`.
- Use descriptive variable and function names.
- Prefer small functions with clear responsibilities.
- Handle errors explicitly.
- Avoid unnecessary global variables.
- Avoid deeply nested conditional logic when a clearer structure is possible.
- Use comments to explain non-obvious decisions, not to repeat the code.
- Avoid premature optimization.

### Naming conventions

Use consistent naming:

| Element | Convention | Example |
|---|---|---|
| Variables | camelCase | `currentQuestion` |
| Functions | camelCase | `calculateRawScore()` |
| Classes | PascalCase | `ScoringEngine` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_DURATION` |
| CSS classes | kebab-case | `question-card` |
| File names | Match established project conventions | `QuestionService.js` |

Follow the naming conventions already used in a module when modifying existing code.

### Maintainability

- Avoid duplicated business logic.
- Avoid unnecessarily long functions.
- Avoid unexplained numeric or string literals when named constants would improve clarity.
- Use defensive validation for external or imported data.
- Do not silently ignore errors.
- Do not use mock data as if it were real learner data.

---

## 6. UI and Design Guidelines

The application uses a hybrid visual design.

### Dashboard and learning pages

Use a friendly, modern academic style:

- Navy and white as the primary visual foundation.
- Blue, warm yellow, and teal as supporting accents.
- Rounded cards and clear visual hierarchy.
- Friendly illustrations where appropriate.
- Readable typography.
- Meaningful progress indicators and charts.
- Responsive layouts.

### Examination interface

Use a professional examination style:

- Neutral white and light-gray surfaces.
- Minimal decorative elements.
- Clear typography and readable question layouts.
- Prominent countdown timer.
- Visible section information.
- Clear question navigation.
- Distinguishable answered, unanswered, and flagged states.
- Consistent and predictable controls.

### Design consistency

Use shared CSS variables and design tokens.

Initial design colors:

```css
:root {
  --color-navy: #183153;
  --color-blue: #3B82F6;
  --color-yellow: #F4B942;
  --color-teal: #2A9D8F;
  --color-background: #F7F9FC;
}
```

These are initial design references. Reuse the project's established variables rather than hardcoding colors throughout individual components.

### Accessibility and responsiveness

- Support keyboard navigation.
- Maintain visible focus indicators.
- Use semantic HTML.
- Provide meaningful labels for controls.
- Use sufficient color contrast.
- Do not rely on color alone to communicate status.
- Ensure layouts work on desktop, tablet, and mobile screens.
- Avoid fixed dimensions that cause content overflow.

Do not sacrifice examination readability for decorative effects.

---

## 7. Question Bank and Content Rules

Question content is a critical part of the application.

Follow `docs/question-schema.md` for the complete data structure and validation rules.

### Content lifecycle

The approved workflow is:

```text
AI-assisted generation
        |
        v
content/drafts/
        |
        v
Automated validation
        |
        v
Human review
        |
        v
content/reviewed/
        |
        v
Final approval
        |
        v
src/data/questions/approved/
        |
        v
Production application
```

### Mandatory rules

1. Never load draft questions into the production application.
2. Never load reviewed but unapproved questions into the production application.
3. Only load questions from the approved production question bank.
4. Do not hardcode question content inside UI components.
5. Do not invent question IDs or reuse existing IDs.
6. Follow the approved question schema.
7. Use separate `examSection` and `category` fields.
8. Use `sentence-completion` or `error-identification`; represent error-identification sentences through ordered `sentenceParts`.
9. Preserve passage and audio references and shared resources.
10. Keep answer keys and explanations consistent with the question data.
11. Do not modify approved question content without appropriate review.
12. Do not claim that automated validation guarantees educational accuracy.

### Question generation

When asked to generate questions:

- Follow the specified TOEFL ITP Level 1 section and question format.
- Use original content.
- Provide exactly one defensible correct answer where the question format requires it.
- Include plausible distractors.
- Provide an accurate explanation and learning point.
- Use the approved difficulty classifications.
- Include all required schema fields.
- Avoid reproducing copyrighted ETS examination content.

Generated questions must remain drafts until human approval is explicitly provided.

### Test-set availability

The initial 60-question target is a prototype dataset, not a complete examination question bank.

Do not:
- Present the prototype dataset as a complete TOEFL ITP examination.
- Enable a Full Test with incomplete approved question sets.
- Duplicate questions merely to satisfy the required examination count.
- Invent missing questions or test-set entries.

---

## 8. Examination and Practice Rules

Follow the requirements in `docs/requirements.md` and `docs/scoring-rules.md`.

### TOEFL ITP Level 1 structure

| Section | Questions | Duration |
|---|---:|---:|
| Listening Comprehension | 50 | 35 minutes |
| Structure and Written Expression | 40 | 25 minutes |
| Reading Comprehension | 50 | 55 minutes |
| Full Test | 140 | 115 minutes |

### Examination behavior

- Use section-specific countdown timers.
- Allow question navigation within the current section.
- Allow answer changes before section submission.
- Support question flagging.
- Preserve unanswered questions as unanswered.
- Automatically submit when the section deadline expires.
- Prevent submitted sections from being reopened.
- Treat timed-out sections as locked.
- Use attempt statuses `in-progress`, `completed`, and `abandoned`; use section statuses `not-started`, `in-progress`, `submitted`, and `timed-out`.
- Preserve examination state for interrupted-session recovery.
- Do not expose explanations or correct answers during an active examination.
- Do not allow listening transcript access, replay, or seeking during examination mode.

Do not weaken examination restrictions to simplify implementation.

### Practice behavior

Practice Mode should support:

1. Topic-Based Practice.
2. Random Practice.
3. Weakness-Based Practice.
4. Custom Practice.

Practice sessions may provide:
- Immediate answer feedback.
- Correct answers and explanations.
- Learning points.
- Listening replay.
- Listening transcripts.
- Session summaries.
- Performance tracking.

Keep Practice Mode and Examination Mode behavior separate.

---

## 9. Database and Data Persistence Rules

Follow `docs/database-schema.md`.

### Storage decisions

- IndexedDB is the primary application storage.
- Use `idb` for IndexedDB interactions.
- LocalStorage is reserved for lightweight preferences.
- Do not use LocalStorage as a replacement for examination or learner records.

### Database access

- Access IndexedDB through the database service and repository layer.
- Do not scatter direct database operations across UI components.
- Use consistent data structures.
- Handle database failures explicitly.
- Validate imported data before saving it.
- Use versioned JSON backups and merge records by unique IDs with conflict detection.
- Keep database and backup format versions independent.
- Use versioned IndexedDB migrations and never silently reset after upgrade failures.

### Examination recovery

The application must support interrupted examination recovery.

Preserve:
- Attempt ID.
- Selected question order.
- Current section.
- Current question.
- Selected answers.
- Flagged questions.
- Start timestamp.
- Deadline timestamp.
- Section submission status.

Calculate remaining time using the saved deadline timestamp.

Do not rely exclusively on an in-memory countdown or remaining-seconds value.

Do not claim that data has been saved before the corresponding database operation succeeds.

### Historical data integrity

- Preserve completed attempts.
- Preserve question snapshots used in examinations.
- Do not allow later question edits to silently change historical results.
- Do not overwrite learner records without an explicit and documented operation.

---

## 10. Scoring and Analytics Rules

Follow `docs/scoring-rules.md`.

### Raw scoring first

The application must calculate and preserve raw performance data before any scaled-score conversion is introduced.

Use the defined calculations:

```text
Raw Score = Correct Answers

Accuracy =
(Correct Answers / Total Questions) × 100

Attempted Accuracy =
(Correct Answers / (Correct Answers + Incorrect Answers)) × 100
```

Handle zero denominators safely.
Attempted accuracy must be null when no questions are answered. Keep Practice Mode, Section Test, and Full Test analytics distinguishable.

Use answered questions only for topic accuracy and require at least five answered questions before weakness classification. Prioritize repeated weaknesses across sessions.

### Scaled scores

Do not invent TOEFL ITP scaled-score conversion tables or claim unofficial calculations are official scores.

Only implement scaled-score conversion after the required conversion information has been verified and approved.

Clearly distinguish:
- Raw scores.
- Project-defined learning analytics.
- Estimated scaled scores, if introduced.
- Official TOEFL ITP scores.

### Recommendations

- Base recommendations on actual learner performance.
- Respect minimum question thresholds.
- Do not classify a topic as a weakness based on insufficient evidence.
- Keep internal educational accuracy bands separate from official ETS classifications.

---

## 11. Licensing and Attribution

- License application source code under MIT.
- License original educational content under CC BY 4.0.
- License audio and illustrations individually and store attribution and licensing metadata.
- Preserve third-party licenses and do not apply project licenses to content the project does not own or have rights to license.

---

## 12. Testing Requirements

Follow `docs/testing-strategy.md`.

### Required testing practices

- Add unit tests for business logic.
- Add integration tests for interactions between important modules.
- Test error and failure scenarios, not only successful paths.
- Validate question bank content.
- Test database persistence and examination recovery.
- Test production builds.
- Perform manual UI verification where appropriate.

### High-priority test areas

1. Question validation.
2. Answer validation.
3. Raw scoring.
4. Timer and deadline calculations.
5. Examination state transitions.
6. Section submission.
7. Interrupted examination recovery.
8. IndexedDB persistence.
9. Export and import.
10. Performance analytics and recommendations.

### Before completing a task

Run the relevant checks, such as:

```bash
npm run lint
npm run test
npm run validate:questions
npm run build
```

Only run scripts that have been configured in the project.

If a test cannot be executed, state why. Never report a test as passed when it has not actually been run.

Do not modify or remove a test merely to make an implementation appear successful. Fix the underlying issue or explain why the test itself needs revision.

---

## 13. GitHub Pages and Static Hosting Constraints

The application is intended to run on GitHub Pages.

Therefore:

- Use Vite-compatible asset paths.
- Respect the configured Vite base path.
- Use hash-based routing.
- Do not assume server-side routing or API endpoints exist.
- Do not rely on filesystem access from browser code.
- Do not store secrets in frontend code.
- Test audio and image assets in the production build.
- Ensure IndexedDB functionality works on the deployed HTTPS site.

### Security limitation

This application is a static frontend application.

Question data and answer keys included in client-accessible files cannot be guaranteed secret.

Do not claim that hiding an answer in the UI protects it from users inspecting the application bundle.

Do not introduce fake authentication or misleading security mechanisms.

---

## 14. Dependencies and Architecture Changes

Before introducing a new dependency or changing the architecture:

1. Explain the problem that needs to be solved.
2. Identify the existing solution, if any.
3. Explain why the proposed change is necessary.
4. Identify the affected modules.
5. Explain possible maintenance or compatibility implications.
6. Request approval before proceeding.

Do not:
- Add a framework without approval.
- Replace IndexedDB with another storage system without approval.
- Introduce a backend into the MVP without approval.
- Rewrite working modules unnecessarily.
- Change established data structures without considering existing records and migration requirements.

Prefer incremental improvements over large rewrites.

---

## 15. Working with Existing Code

Before modifying an existing feature:

1. Inspect the relevant files.
2. Understand the current implementation.
3. Identify dependencies and affected modules.
4. Check existing tests.
5. Identify functionality that must be preserved.

When implementing changes:

- Modify only the necessary files.
- Preserve working functionality.
- Avoid unrelated refactoring.
- Avoid duplicating existing services or utilities.
- Keep changes small and reviewable.
- Explain significant modifications.

If existing code conflicts with the approved specifications, report the conflict rather than silently choosing a new design.

---

## 16. Expected Response for Implementation Tasks

When responding to a development request, organize your work around the following:

### Before implementation

Briefly state:
- What will be implemented.
- Which specifications are relevant.
- Which files are expected to change.
- Any important assumptions or unresolved decisions.

For straightforward, low-risk changes, this explanation can be brief.

### During implementation

- Follow the approved architecture.
- Make incremental changes.
- Keep code readable.
- Add relevant tests.
- Avoid unrelated modifications.

### After implementation

Summarize:
- What was implemented.
- Which files were created or modified.
- Which tests or checks were run.
- Whether they passed or failed.
- Any limitations or remaining tasks.

Do not claim that the application has been tested, deployed, or verified unless the corresponding action was actually performed.

---

## 17. Final Instructions

The developer remains responsible for approving requirements, architecture, generated code, and educational content.

GitHub Copilot should act as a careful implementation assistant.

The most important priorities are:

1. Follow the approved project specifications.
2. Maintain a simple and modular architecture.
3. Preserve learner data and examination state.
4. Ensure scoring and examination behavior are correct.
5. Use only approved question content in production.
6. Write and run meaningful tests.
7. Avoid unapproved dependencies and architectural changes.
8. Explain important assumptions and limitations.
9. Implement features incrementally.
10. Never sacrifice correctness to make a feature appear complete.

**When uncertain, inspect the existing documentation and code, explain the uncertainty, and ask before making a consequential change.**

**End of Document**