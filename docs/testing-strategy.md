# Testing and Quality Assurance Strategy

**Filename:** `docs/testing-strategy.md`  
**Document title:** Testing and Quality Assurance Strategy  
**Version:** 1.0  
**Status:** Project Specification

**Related documents:**
- `docs/requirements.md` — Master Project Requirements
- `docs/architecture.md` — Architecture Specification
- `docs/question-schema.md` — Question Bank Schema and Content Validation Specification
- `docs/database-schema.md` — Database Schema and Data Persistence Specification
- `docs/scoring-rules.md` — Scoring and Performance Analytics Specification
- `docs/development-workflow.md` — Development Workflow and Git Guidelines

---

## 1. Purpose

This document defines the testing and quality assurance strategy for the TOEFL ITP Learning and Simulation application.

The goal is to ensure that the application:

- Produces correct and consistent results.
- Presents valid and educationally appropriate questions.
- Handles examination timing and submission correctly.
- Preserves learner progress and examination history.
- Recovers interrupted examinations reliably.
- Works across supported screen sizes and browsers.
- Remains maintainable as new features are introduced.

Testing must be incorporated throughout development rather than postponed until the application is nearly complete.

## 2. Testing Principles

### 2.1 Correctness before appearance

A visually complete interface does not mean a feature is working correctly.

Business logic, examination rules, data persistence, and scoring calculations must be verified independently of visual presentation.

### 2.2 Test important logic independently

Core functionality should be designed so it can be tested without requiring the entire application to run.

Examples include:
- Answer validation.
- Raw score calculation.
- Timer calculations.
- Question selection.
- Performance classification.
- Recommendation generation.
- Examination state transitions.

### 2.3 Test realistic user scenarios

Testing should cover complete user journeys, including unusual situations such as:
- Refreshing the browser during an examination.
- Closing and reopening the application.
- Losing access to local storage.
- Leaving questions unanswered.
- Reaching the examination deadline.
- Attempting to reopen a submitted section.

### 2.4 Automated and human testing are complementary

Automated tests verify predictable technical behavior.

Human review remains necessary for:
- Question quality.
- Correctness of explanations.
- Ambiguous answer choices.
- Audio clarity.
- Reading passage quality.
- Usability and learning experience.

### 2.5 Do not claim success without verification

A generated feature is not considered complete until its relevant tests and acceptance criteria have passed.

---

## 3. Testing Scope

Testing is divided into five levels.

| Testing level | Purpose | Primary method |
|---|---|---|
| Unit testing | Verify individual functions and modules | Vitest |
| Integration testing | Verify interactions between modules and services | Vitest |
| Content validation | Verify question bank structure and eligibility | Automated validation + human review |
| User interface testing | Verify visual behavior and user interaction | Manual testing initially |
| Deployment testing | Verify the production application on GitHub Pages | Manual testing + CI checks |

Automated browser end-to-end testing may be introduced in a later development phase if the application becomes sufficiently complex to justify it.

---

## 4. Testing Tools and Environment

### 4.1 Approved testing tools

| Tool | Purpose | Status |
|---|---|---|
| Vitest | Unit and integration testing | Approved |
| ESLint | Code quality and static checks | Approved |
| Prettier | Formatting consistency | Approved |
| Vite | Production build verification | Approved |
| Browser developer tools | Debugging and manual verification | Approved |
| Playwright | Browser end-to-end testing | Future consideration |

Additional testing dependencies may be introduced when necessary, subject to the dependency policy in `docs/development-workflow.md`.

For example, a DOM testing environment or IndexedDB test helper may be useful when implementing UI and database integration tests. Their adoption should be evaluated when those phases begin.

### 4.2 Test environment

Tests should be repeatable and independent of the developer's personal data.

Use:
- Dedicated test fixtures.
- Predictable sample questions.
- Controlled timestamps where timing is involved.
- Isolated database instances for persistence tests.
- Known expected results.
- Clean test data between test cases.

Tests must not modify real learner records.

### 4.3 Test file organization

Use the following structure:

```text
tests/
├── unit/
│   ├── scoring/
│   ├── examination/
│   ├── practice/
│   ├── analytics/
│   └── utils/
│
├── integration/
│   ├── question-loading/
│   ├── database/
│   ├── practice-session/
│   ├── examination-session/
│   └── export-import/
│
├── fixtures/
│   ├── questions/
│   ├── passages/
│   ├── audio/
│   └── attempts/
│
└── manual/
    ├── ui-checklist.md
    └── release-checklist.md
```

This structure may be adjusted as the implementation evolves.

---

## 5. Unit Testing Strategy

Unit tests verify individual functions or modules independently.

They should focus on deterministic business logic that produces predictable outputs from known inputs.

### 5.1 Question validation

Verify that the question validation logic correctly identifies:

- Valid question records.
- Missing required fields.
- Invalid section or topic values.
- Invalid `examSection` or `category` values.
- Invalid question formats.
- Missing or malformed `sentenceParts`.
- Unsupported difficulty values.
- Invalid question types.
- Duplicate question IDs.
- Missing answer options.
- Incorrect answer references.
- Missing explanations.
- Missing learning points.
- Invalid passage references.
- Invalid audio references.
- Questions that are not approved for production.

Example test scenarios:

| Scenario | Expected result |
|---|---|
| Valid Structure question | Pass |
| Question has no ID | Fail |
| Question has only three options | Fail |
| Correct answer references a nonexistent option | Fail |
| Question references a missing passage | Fail |
| Draft question appears in production bank | Fail |

### 5.2 Answer validation

Verify that answer validation correctly handles:

- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Invalid answer selections.
- Different question formats.
- Questions with selectable `sentenceParts`.

For Written Expression, verify that the correct segment is evaluated rather than treating the question as a conventional sentence-completion question.

### 5.3 Scoring engine

Scoring tests must verify the raw scoring calculations defined in `docs/scoring-rules.md`.

Important scenarios include:

| Scenario | Expected result |
|---|---|
| All answers correct | 100% accuracy |
| All answers incorrect | 0% accuracy |
| All answers unanswered | 0 correct, 0 attempted |
| Mix of correct and incorrect answers | Correct raw score and accuracy |
| Unanswered questions included | Counted in total questions |
| No questions in a result | Avoid division-by-zero errors |

Verify these formulas:

**Raw score**

```text
Raw Score = Number of Correct Answers
```

**Accuracy**

```text
Accuracy = (Correct Answers / Total Questions) × 100
```

**Attempted Accuracy**

```text
Attempted Accuracy =
(Correct Answers / (Correct Answers + Incorrect Answers)) × 100
```

The implementation must handle zero denominators safely.

When no questions are answered, attempted accuracy must be `null`, not zero. Topic accuracy must use answered questions only, require at least five answered questions before weakness classification, and keep Practice, Section Test, and Full Test analytics separate.

Scaled score conversion must not be implemented using invented or unverified conversion values. Until a verified conversion table is available, tests should confirm that the application reports raw performance without presenting an unofficial calculation as an official scaled score.

### 5.4 Timer calculations

Timer logic must be tested independently from the visible countdown component.

Test:
- Initial duration.
- Remaining time calculation.
- Time elapsed.
- Deadline reached.
- Expired examination.
- Browser refresh during an examination.
- Resuming an examination.
- Invalid or missing deadline data.

The remaining time must be calculated from the saved deadline timestamp, not from a counter that restarts when the page reloads.

Example:

```text
Section duration: 25 minutes
Start time: 10:00
Deadline: 10:25

Resume at 10:10
Expected remaining time: 15 minutes

Resume at 10:26
Expected remaining time: 0 seconds
Expected behavior: Examination is expired and must be submitted.
```

Use controlled time in tests so that timer tests do not depend on actual waiting.

### 5.5 Examination state management

Test the valid examination state transitions.

Expected behavior includes:

- An examination can be started.
- An in-progress examination can be resumed.
- A question can be answered.
- An answer can be changed before submission.
- A question can be flagged and unflagged.
- A section can be submitted.
- An expired section can be automatically submitted.
- A submitted section cannot be reopened.
- A completed examination cannot return to an in-progress state.

Invalid state transitions must be rejected or handled safely.

### 5.6 Analytics and recommendations

Test:
- Overall accuracy calculations.
- Section-level accuracy.
- Topic-level accuracy.
- Performance trends.
- Practice versus examination result separation.
- Minimum question thresholds.
- Weakness classification.
- Recommendation selection.

Verify the project-defined accuracy bands:

| Accuracy | Recommendation |
|---|---|
| Below 50% | Review fundamentals |
| 50–69% | Focused practice |
| 70–84% | Intermediate practice |
| 85–94% | Advanced practice |
| 95–100% | Maintain proficiency |

These are internal educational recommendations, not official ETS classifications.

Weakness classification must not be based on insufficient evidence. The minimum threshold defined in the scoring specification (initially five answered questions) must be respected.

---

## 6. Integration Testing Strategy

Integration tests verify that different application modules work correctly together.

### 6.1 Question loading

Verify that:
- The application loads approved questions.
- Question data is parsed correctly.
- Questions are filtered by section.
- Questions are filtered by topic.
- Questions can be selected by difficulty.
- Referenced passages are available.
- Referenced audio assets can be resolved.
- Draft and reviewed content are not included in the production question bank.

### 6.2 IndexedDB persistence

Verify that the database layer can:

- Initialize the database.
- Create the required object stores.
- Save examination attempts.
- Save responses.
- Save results.
- Save question snapshots.
- Save settings where applicable.
- Retrieve historical attempts.
- Update in-progress examinations.
- Delete or reset data when explicitly requested.
-Upgrade representative previous database versions through every migration.
-Preserve existing records after a successful upgrade.
-Report and preserve existing data after an upgrade failure.

Also test failure scenarios:
- Database initialization failure.
- Write operation failure.
- Missing records.
- Invalid data.
- Database version upgrade.
- Storage unavailable or blocked.

The application must not display a successful save confirmation if the database operation fails.

If persistence fails during an examination, the application should communicate the issue clearly and avoid falsely claiming that the examination state has been saved.

### 6.3 Practice session workflow

Verify the complete practice workflow:

1. Select a practice mode.
2. Configure the practice session.
3. Load eligible questions.
4. Display questions and answer options.
5. Submit an answer.
6. Display immediate feedback.
7. Show the correct answer and explanation.
8. Complete the session.
9. Calculate the session result.
10. Save the attempt and responses.
11. Display the session summary.

Test all four practice modes:
- Topic-Based Practice.
- Random Practice.
- Weakness-Based Practice.
- Custom Practice.

### 6.4 Full examination workflow

Verify the complete examination workflow:

1. Open Full Test Simulation.
2. Select an available test.
3. View examination instructions.
4. Confirm readiness.
5. Start the examination.
6. Display the correct questions and timer.
7. Navigate between questions.
8. Change answers before submission.
9. Flag questions.
10. Submit a section.
11. Transition to the next section.
12. Complete all sections.
13. Calculate results.
14. Save the completed attempt.
15. Display the result and answer review.

Verify that a Full Test cannot start when the required complete approved question set is unavailable.

### 6.5 Interrupted examination recovery

This is a high-priority integration test because the project explicitly supports examination recovery.

Test these scenarios:

| Scenario | Expected behavior |
|---|---|
| Refresh during an examination | Restore saved state |
| Close and reopen browser | Offer or perform examination recovery |
| Change selected answer before refresh | Restore latest saved answer |
| Flag a question before refresh | Restore flag state |
| Navigate to another question before refresh | Restore current question |
| Resume before deadline | Continue with calculated remaining time |
| Resume after deadline | Automatically submit expired section |
| Resume after section submission | Do not reopen submitted section |
| Resume after timed-out section | Do not reopen timed-out section |
| Missing or corrupted saved state | Show a clear recovery error |

The saved examination state should preserve:
- Attempt ID.
- Selected question order.
- Current section.
- Current question.
- Selected answers.
- Flagged questions.
- Start timestamp.
- Deadline timestamp.
- Section submission status.

### 6.6 Export and import

Verify that:
- User data can be exported as JSON.
- The exported file contains the expected data.
- Valid backups can be imported.
- Invalid JSON is rejected.
- Unsupported backup versions are handled safely.
- New records are imported by unique ID.
- Identical records are skipped without being reported as conflicts.
- Conflicting records are presented to the user for resolution.
- Existing records are preserved by default when conflicts are resolved.
- A conflicting existing record is replaced only after explicit user choice.
- Existing data remains intact if validation, conflict resolution, or restoration fails.
- A failed import rolls back completely and leaves no partial import.
- Imported records remain readable by the application.

Import operations should validate the backup before modifying existing data.

---

## 7. Question Content Quality Assurance

Automated tests cannot determine whether a question is educationally sound.

All production questions require human review before approval.

### 7.1 General question review

Review every question for:

- Grammar and language accuracy.
- Clarity of the instructions.
- Appropriate difficulty.
- Relevance to TOEFL ITP Level 1 preparation.
- One defensible correct answer.
- Plausible but incorrect distractors.
- Correct answer key.
- Accurate explanation.
- Useful learning point.
- Originality and copyright compliance.

### 7.2 Listening quality assurance

Review:
- Audio clarity.
- Natural speech and pronunciation.
- Appropriate speaking speed.
- Correct speaker attribution.
- Consistency between audio and question.
- Accuracy of the transcript.
- Whether the answer can be reasonably inferred from the audio.

For examination mode, verify that transcripts are hidden and replay or seeking is unavailable.

For practice mode, verify that replay and transcript access work as intended.

### 7.3 Structure and Written Expression quality assurance

Review:
- Grammar accuracy.
- Sentence construction.
- Correct answer uniqueness.
- Distractor quality.
- Correct identification of grammatical errors.
- Explanation of the relevant grammatical rule.

For Written Expression, confirm that exactly one entry in `sentenceParts` contains the intended error.

### 7.4 Reading quality assurance

Review:
- Passage coherence.
- Language quality.
- Appropriate passage length.
- Question relevance.
- Accuracy of factual details.
- Validity of inference questions.
- Correct vocabulary usage.
- Correct answer uniqueness.
- Whether questions can be answered from the passage.

### 7.5 Content approval checklist

Before moving a question into the production question bank:

- [ ] Question follows the approved JSON schema.
- [ ] Question ID is unique.
- [ ] Section and topic are correct.
- [ ] Difficulty classification is reasonable.
- [ ] Question content is clear.
- [ ] Exactly one defensible correct answer exists.
- [ ] Distractors are plausible.
- [ ] Answer key is correct.
- [ ] Explanation is accurate.
- [ ] Learning point is useful.
- [ ] Passage or audio references are valid.
- [ ] Copyright and originality requirements are satisfied.
- [ ] Automated validation passes.
- [ ] Human review is complete.
- [ ] Approval status is recorded.

Only approved questions may be included in production.

---

## 8. User Interface and Usability Testing

UI testing verifies that the application is understandable and usable across supported devices.

Initially, this will be performed manually.

### 8.1 Responsive design

Test the application on:
- Desktop screens.
- Laptop screens.
- Tablet screens.
- Mobile screens.

Verify:
- Navigation adapts appropriately.
- Text remains readable.
- Cards and charts do not overflow.
- Examination controls remain accessible.
- Question options are easy to select.
- Modals fit within the viewport.
- The examination timer remains visible.
- The question navigator remains usable.

### 8.2 Dashboard and learning pages

Verify:
- Welcome panel displays correctly.
- Quick action cards navigate to the correct pages.
- Progress information reflects saved data.
- Empty states are meaningful for new learners.
- Section performance summaries are accurate.
- Recent activity displays the correct records.
- Recommended practice reflects actual performance data.

### 8.3 Examination interface

Verify:
- Section name and instructions are correct.
- Timer displays the correct remaining time.
- Question number is correct.
- Answer choices are selectable.
- Selected answers remain visible.
- Question navigation works.
- Flagging works.
- Answered and unanswered states are distinguishable.
- Submission confirmation behaves as specified.
- Submitted sections cannot be reopened.

### 8.4 Accessibility

The application should follow practical accessibility principles.

Verify:
- All interactive elements can be operated with a keyboard.
- Focus indicators are visible.
- Form controls have meaningful labels.
- Buttons have understandable names.
- Text and background contrast are sufficient.
- Information is not communicated through color alone.
- Dialogs can be opened and dismissed appropriately.
- Headings follow a logical hierarchy.
- Images have appropriate alternative text.

The examination interface should prioritize clarity and avoid unnecessary visual distractions.

---

## 9. Audio Testing

Listening Comprehension requires dedicated audio testing.

Verify:
- Audio files load successfully.
- Supported browser audio formats work.
- Playback starts and stops correctly.
- Audio controls behave correctly in practice mode.
- Replay is available in practice mode.
- Transcript access works in practice mode.
- Replay, seeking, and transcript access are restricted in examination mode.
- Audio references remain valid after production deployment.

Test audio playback on supported desktop and mobile browsers.

If an audio file fails to load, show a clear error rather than presenting a broken player without explanation.

---

## 10. Browser and Deployment Testing

### 10.1 Browser compatibility

The initial target is modern desktop and mobile browsers.

At minimum, manually verify the application on:
- Google Chrome.
- Microsoft Edge.
- Mozilla Firefox.
- Safari where an appropriate test device is available.

Focus particularly on:
- IndexedDB.
- Audio playback.
- Timers.
- Responsive layouts.
- Browser refresh and recovery.
- File export and import.

### 10.2 Production build testing

Run:

```bash
npm run build
npm run preview
```

Verify that the production build behaves correctly before deployment.

### 10.3 GitHub Pages testing

After deployment, verify:

- Correct application URL.
- Correct Vite base path.
- No missing CSS or JavaScript assets.
- No missing images or audio.
- Navigation works with hash-based routing.
- IndexedDB works on the deployed HTTPS origin.
- Data remains available after refresh.
- Practice and examination workflows function correctly.
- Export and import work.
- Mobile layout remains usable.

A successful local development server does not guarantee a successful production deployment.

---

## 11. Error Handling and Edge Case Testing

The application should handle unexpected conditions without silently losing user data or presenting misleading results.

Important cases include:

| Area | Edge case | Expected behavior |
|---|---|---|
| Question bank | No eligible questions | Explain that content is unavailable |
| Question bank | Incomplete test set | Disable the relevant complete-test option |
| Practice | User exits early | Preserve or close the attempt according to the defined session policy |
| Examination | Timer reaches zero | Automatically submit the section |
| Examination | Browser refresh | Restore saved examination state |
| Examination | Submitted section reopened | Prevent reopening |
| Database | Save operation fails | Display an error and avoid claiming success |
| Database | Storage unavailable | Explain the limitation and protect existing data |
| Import | Invalid backup | Reject without modifying existing records |
| Audio | File cannot load | Display a clear audio error |
| Results | No answered questions | Display zero accuracy safely without calculation errors |
| Analytics | Insufficient history | Show an appropriate empty or insufficient-data state |

The application should never silently convert a technical failure into a successful examination submission or saved result.

---

## 12. Test Coverage and Quality Gates

Testing effort should prioritize high-risk business logic rather than pursuing an arbitrary overall coverage percentage.

### 12.1 Priority areas

**Critical priority**
- Scoring calculations.
- Answer validation.
- Examination state transitions.
- Timer and deadline calculations.
- Section submission rules.
- Interrupted examination recovery.
- IndexedDB persistence.
- Question bank validation.
- Export and import integrity.

**High priority**
- Practice session workflows.
- Question selection.
- Analytics calculations.
- Recommendation logic.
- Test-set eligibility.

**Standard priority**
- UI presentation.
- Responsive behavior.
- Visual consistency.
- Non-critical interactions.

### 12.2 Coverage expectations

As an initial target:

- Critical business logic should aim for at least 90% statement coverage.
- Other application logic should aim for at least 80% statement coverage as the relevant modules mature.
- Important decision branches and failure paths must be tested, even when coverage percentages are already met.

These are project targets, not proof of correctness. Coverage must not be increased by adding tests that do not verify meaningful behavior.

### 12.3 Quality gates

A feature or phase should not be approved when:

- Critical tests fail.
- Scoring produces incorrect results.
- Examination state can be lost unexpectedly.
- Submitted sections can be reopened.
- Invalid production questions pass validation.
- Production builds fail.
- A serious usability or accessibility issue remains unresolved.

---

## 13. Continuous Integration

GitHub Actions should run the required checks before changes are accepted into the stable branch and before deployment.

The intended CI sequence is:

```text
Code pushed or pull request opened
              |
              v
     Install dependencies
              |
              v
        Run ESLint
              |
              v
   Validate question bank
              |
              v
       Run Vitest
              |
              v
      Build application
              |
              v
      All checks passed?
          /       \
        No         Yes
        |           |
        v           v
   Stop pipeline   Eligible for deployment
```

The workflow should eventually execute:

```bash
npm ci
npm run lint
npm run validate:questions
npm run test
npm run build
```

Deployment should only occur after all required checks pass.

The workflow configuration will be maintained in:

```text
.github/workflows/deploy.yml
```

---

## 14. Phase-Based Testing and Acceptance Criteria

Testing should progress alongside the eight implementation phases defined in `docs/development-workflow.md`.

| Phase | Main testing and acceptance criteria |
|---|---|
| 1. Project Foundation | Development server starts, production build succeeds, basic responsive layout works |
| 2. Dashboard and Navigation | Navigation works, pages render, empty states are meaningful, layout adapts to screen size |
| 3. Question Bank and Data Foundation | Question validation passes, approved questions load, IndexedDB initializes and persists data |
| 4. Practice Center | All four practice modes work, answers are evaluated correctly, feedback and explanations display, results are saved |
| 5. Full Test Simulation | Timers work, navigation and flags work, sections submit correctly, expired sections auto-submit, interrupted tests resume |
| 6. Scoring and Results | Raw scores are correct, results are saved, answer review works, history is accurate |
| 7. Analytics and Settings | Analytics reflect stored records, recommendations follow defined rules, settings and backup/restore work |
| 8. QA and Deployment | Required tests pass, accessibility and browser checks are complete, production deployment is verified |

### 14.1 Phase approval

A phase is considered complete only when:

1. Its intended features have been implemented.
2. Relevant automated tests pass.
3. Required manual checks pass.
4. No unresolved critical defects remain.
5. The production build succeeds.
6. Relevant documentation is updated.

A phase may contain minor known limitations, but they must be documented and must not compromise essential functionality.

---

## 15. Bug Reporting and Resolution

When a defect is discovered, record enough information to reproduce it.

A bug report should include:

- Short descriptive title.
- Affected feature or module.
- Steps to reproduce.
- Expected behavior.
- Actual behavior.
- Browser and device information when relevant.
- Screenshots or error messages where useful.
- Severity and priority.

Suggested severity levels:

| Severity | Description |
|---|---|
| Critical | Data loss, incorrect examination submission, major scoring failure, or application unusable |
| High | Important feature does not work or produces incorrect results |
| Medium | Feature works partially or has a significant usability problem |
| Low | Minor visual issue or non-critical inconvenience |

Critical and high-severity defects should be resolved before the affected phase is approved.

---

## 16. Final Quality Assurance Policy

The application is an educational tool, so correctness and learner trust are essential.

Question quality, scoring accuracy, examination behavior, and data persistence must receive particular attention.

Automated testing should be used wherever behavior is predictable, while human review should remain responsible for educational quality and user experience.

No feature should be considered complete merely because it has been implemented or appears to work visually.

The project should be tested continuously, with clear acceptance criteria for every implementation phase.

**End of Document**