# Architecture Specification
## Independent TOEFL ITP Level 1 Learning & Simulation Application

**Document status:** Initial specification  
**Version:** 1.0  
**Related document:** `docs/requirements.md`  
**Architecture type:** Modular client-side application  
**Deployment:** GitHub Pages

---

# 1. Architecture Overview

## 1.1 Architectural Approach

The application will use a modular, layered architecture built with Vanilla JavaScript ES Modules.

The architecture separates the application into five primary responsibility areas:

1. **Presentation** — renders pages and UI components.
2. **Application logic** — coordinates user actions and application workflows.
3. **Domain logic** — handles examination, practice, scoring, analytics, and recommendations.
4. **Data access** — manages repositories, persistence, and data exchange.
5. **Content** — contains the approved question bank and referenced assets.

Business rules must not be embedded in UI components.

The purpose of this separation is to make the application easier to understand, test, maintain, and extend.

A page should not directly manipulate IndexedDB, calculate examination scores, or implement recommendation algorithms. Those responsibilities belong to dedicated modules.

## 1.2 High-Level Architecture

```mermaid
flowchart TB
    User[User]

    subgraph Presentation["Presentation"]
        Router[Router]
        Pages[Application Pages]
        Components[Reusable UI Components]
    end

    subgraph Application["Application Logic"]
        Controllers[Application Controllers]
    end

    subgraph Business["Domain Logic"]
        Practice[Practice Engine]
        Test[Test Engine]
        Scoring[Scoring Engine]
        Analytics[Analytics Engine]
        Recommendation[Recommendation Engine]
    end

    subgraph Services["Data Access"]
        QuestionService[Question Service]
        AttemptService[Attempt Service]
        ResultsService[Results Service]
        AudioService[Audio Service]
        ExportService[Export Service]
        Repositories[Database Repositories]
    end

    subgraph Data["Content"]
        JSON[Approved JSON Content]
        IndexedDB[(IndexedDB)]
        LocalStorage[(LocalStorage)]
        Assets[Audio and Image Assets]
    end

    User --> Router
    Router --> Pages
    Pages --> Components
    Pages --> Controllers
    Controllers --> Practice
    Controllers --> Test
    Controllers --> Scoring
    Controllers --> Analytics
    Controllers --> Recommendation
    Practice --> QuestionService
    Test --> QuestionService
    Test --> AttemptService
    Scoring --> ResultsService
    Analytics --> ResultsService
    Recommendation --> Analytics
    QuestionService --> JSON
    AudioService --> Assets
    AttemptService --> Repositories
    ResultsService --> Repositories
    ExportService --> Repositories
    Repositories --> IndexedDB
    Controllers --> LocalStorage
```

This is a logical architecture. It does not require a separate file for every box immediately.

---

# 2. Architectural Principles

The following principles govern implementation.

## 2.1 Separation of Concerns

Each module should have one clearly defined responsibility.

Examples:

- `TestEngine.js` manages examination behavior.
- `ScoringEngine.js` calculates scores.
- `DatabaseService.js` initializes and manages the database connection.
- `AttemptRepository.js` stores and retrieves examination attempts.
- `TestInterface.js` renders the examination interface.

The UI should not contain duplicated business rules.

## 2.2 Single Source of Truth

Avoid maintaining the same information independently in multiple places.

Examples:

- Question content comes from the approved question bank.
- Examination state comes from the active attempt.
- Historical performance comes from saved results and responses.
- Learning preferences come from the IndexedDB settings store; interface preferences come from LocalStorage.

## 2.3 Explicit Data Flow

Data should move through defined interfaces rather than arbitrary dependencies between modules.

A page should request an operation from a controller or application service. The controller coordinates the relevant business logic and services.

## 2.4 Reusability

Question-rendering components, timers, progress indicators, and answer controls should be reusable across appropriate pages.

Practice and examination modes may share presentation components while maintaining different behavioral rules.

## 2.5 Testability

Critical business logic must be independent of the browser DOM wherever practical.

This allows functions such as answer evaluation, score calculation, and timer calculations to be tested without opening the application interface.

## 2.6 Progressive Implementation

The architecture is a target structure, not a requirement to implement every module at once.

Create modules when their responsibilities become necessary.

---

# 3. Layer Responsibilities

## 3.1 Presentation Layer

**Directories:** `src/pages/`, `src/components/`, `src/router/`

Responsible for:

- Rendering application pages.
- Displaying question content.
- Showing navigation and controls.
- Displaying loading, error, and empty states.
- Receiving user interactions.
- Updating visible UI based on application state.

Must not:

- Directly query IndexedDB.
- Calculate raw or scaled scores.
- Decide which questions are considered weaknesses.
- Implement examination timing rules independently.
- Load draft questions.

### Pages

| Page | Responsibility |
|---|---|
| Dashboard | Learning overview and quick actions |
| TestSelection | Available examinations and test-set selection |
| TestInstructions | Examination instructions and readiness confirmation |
| TestInterface | Active examination |
| PracticeCenter | Practice configuration and selection |
| PracticeInterface | Active practice session |
| Results | Session results and answer review |
| Progress | Historical learning analytics |
| History | Examination attempt records |
| Settings | Preferences and data management |

### Reusable Components

Components should be focused on presentation and user interaction.

Examples:

- `Sidebar`
- `Header`
- `Modal`
- `Button`
- `Card`
- `ProgressBar`
- `Timer`
- `QuestionCard`
- `QuestionNavigator`
- `AudioPlayer`

A component may manage its own temporary presentation state, but persistent application data must be coordinated through the appropriate application logic.

## 3.2 Application Layer

**Directory:** `src/app/`

This layer coordinates workflows between pages, business logic, and services.

It acts as the bridge between the presentation layer and the underlying application capabilities.

Recommended controllers:

| Controller | Responsibility |
|---|---|
| `DashboardController` | Prepare dashboard data |
| `PracticeController` | Coordinate practice workflows |
| `TestController` | Coordinate examination workflows |
| `ResultsController` | Prepare and retrieve session results |
| `ProgressController` | Prepare analytics for the progress page |
| `SettingsController` | Manage preferences and data-management operations |

Controllers should:

1. Receive user requests.
2. Call the appropriate engine or service.
3. Handle operation results and errors.
4. Return presentation-ready data where appropriate.

Controllers should not independently implement business rules that belong in engines.

## 3.3 Business Logic Layer

**Directory:** `src/domain/`

This layer contains the core educational and examination logic.

### PracticeEngine.js

Responsible for:

- Creating practice sessions.
- Selecting questions based on configuration.
- Managing question order.
- Evaluating answers.
- Providing immediate feedback.
- Generating practice summaries.

Practice sessions may use flexible question counts and optional time limits.

### TestEngine.js

Responsible for:

- Creating Section Tests and Full Tests.
- Validating test-set completeness.
- Managing examination state.
- Managing section transitions.
- Tracking selected answers and flagged questions.
- Managing section deadlines.
- Enforcing submission rules.
- Handling examination recovery.

It must not calculate scaled scores.

### ScoringEngine.js

Responsible for:

- Calculating correct answers.
- Calculating incorrect answers.
- Counting unanswered questions.
- Calculating raw scores.
- Calculating accuracy.
- Calculating attempted accuracy.
- Producing section and topic performance summaries.

Future scaled-score conversion must be implemented separately from raw scoring and must require verified conversion data.

### AnalyticsEngine.js

Responsible for:

- Aggregating historical performance.
- Calculating section-level trends.
- Calculating topic-level accuracy.
- Comparing practice and examination results.
- Measuring learning activity over time.

It should consume historical records rather than maintain a separate, independently editable copy of performance data.

### RecommendationEngine.js

Responsible for:

- Identifying repeated weaknesses.
- Prioritizing learning topics.
- Recommending appropriate practice activities.
- Applying minimum evidence thresholds.

Recommendations should be based on historical performance, not isolated mistakes.

---

# 4. Service and Data Access Layer

**Directories:** `src/services/` and `src/database/`

This layer provides controlled access to static content, persistent data, and browser resources.

## 4.1 QuestionService.js

Responsibilities:

- Load approved question data.
- Retrieve questions by ID, learning category, and examination section.
- Select questions for practice sessions.
- Retrieve associated reading passages.
- Resolve listening audio references.
- Validate that referenced content exists.

The Vite content adapter must import question files only from `src/data/questions/approved/`. It must never load content from `content/drafts/`, `content/reviewed/`, or test fixtures. The question status is an additional runtime check, not the publication boundary.

It should provide a consistent interface regardless of how approved content is organized internally.

The content service exposes retrieval operations such as `getAllQuestions()`, `getQuestionsByCategory()`, `getQuestionsByExamSection()`, `getQuestionById()`, and passage/audio lookup by ID. Empty approved collections are valid; malformed records and unresolved references must fail with a clear content-loading error.

`QuestionValidationService.js` provides pure question-schema validation shared by the production
question validator, test-set readiness checks, and snapshot creation.

`TestSetService.js` loads the approved test-set manifest and combines it with the question service
to validate set composition, calculate readiness, and prepare questions in manifest order.
`QuestionSnapshotService.js` captures approved question content and resolved shared resources, then
persists the complete ordered set through snapshot and attempt repositories.

`PracticeEngine.js` selects unique questions from the approved question service using validated
practice filters. `PracticeSessionService.js` creates practice attempts, coordinates immutable
snapshots, persists answer/flag/navigation changes, and resumes in-progress sessions. It uses the
existing repositories and creates a completion-only result atomically with practice completion.
The `ResultsRepository` can later update that pending result in place when scoring is introduced.

## 4.2 AttemptService.js

Responsibilities:

- Create new attempts.
- Save examination and practice progress.
- Retrieve active attempts.
- Update attempt status.
- Resume interrupted attempts.
- Finalize completed attempts.
- Coordinate question snapshots.

It should use repositories for database operations rather than implementing IndexedDB queries directly.

## 4.3 ResultsService.js

Responsibilities:

- Retrieve responses.
- Coordinate score calculation.
- Save a final result atomically with attempt completion.
- Populate a pending result in place when scoring is introduced.
- Retrieve historical results.
- Prepare data for answer review.

The service must preserve the relationship between a result and its original question snapshots.

## 4.4 AudioService.js

Responsibilities:

- Resolve audio asset references.
- Provide audio-group metadata and a Vite-base-aware asset URL.
- Control audio playback.
- Enforce practice/examination playback restrictions.
- Handle audio-loading errors.

Audio asset paths are stored relative to `public/` and are prefixed with Vite's `import.meta.env.BASE_URL` at runtime. This preserves paths under the GitHub Pages repository base.

Published audio assets are immutable: never overwrite or modify a file at an existing published
path. A revised recording must use a new versioned asset path, with the audio-group version
incremented. Historical snapshots retain the original path and complete audio-group metadata.
Apply the same immutable-path policy to any externally stored asset referenced by a historical
snapshot. Audio binaries remain static application assets and are not copied into IndexedDB
snapshots for the MVP.

The examination interface must not expose replay or seeking functionality for listening recordings.

Do not rely exclusively on hiding browser controls for enforcement. The examination workflow must also prevent prohibited playback actions through application logic.

## 4.5 ExportService.js

Responsibilities:

- Export user data into JSON.
- Validate imported JSON.
- Check data version compatibility.
- Restore supported records.
- Handle import/export errors.

Import operations should validate the complete backup before applying changes. Import new records, skip identical records, and present conflicts to the user. Preserve existing records by default; replace a conflicting record only after the user explicitly chooses replacement. Apply the resolved import transactionally. If validation, conflict resolution, or restoration fails, roll back the import and preserve existing data; partial restoration is not allowed.

---

# 5. Database Architecture

## 5.1 Storage Strategy

The application uses two browser storage mechanisms.

| Storage | Purpose |
|---|---|
| IndexedDB | Attempts, responses, results, snapshots, learning preferences |
| LocalStorage | Small interface preferences such as theme and sidebar state |

Use the `idb` library to simplify IndexedDB operations.

## 5.2 IndexedDB Stores

Initial proposed object stores:

| Store | Primary key | Purpose |
|---|---|---|
| `attempts` | `attemptId` | Practice and examination attempts |
| `responses` | `responseId` | Individual question responses |
| `results` | `resultId` | Completed session results |
| `questionSnapshots` | `snapshotId` | Historical question content |
| `settings` | `key` | Persistent learning preferences and other backup-worthy settings |

Learning preferences have one authoritative copy in IndexedDB. LocalStorage is limited to interface preferences.

### Relationships

```mermaid
erDiagram
    ATTEMPTS ||--o{ RESPONSES : contains
    ATTEMPTS ||--o{ RESULTS : produces
    ATTEMPTS ||--o{ QUESTION_SNAPSHOTS : preserves

    ATTEMPTS {
        string attemptId PK
        string mode
        string status
        datetime startedAt
        datetime completedAt
    }

    RESPONSES {
        string responseId PK
        string attemptId FK
        string questionId
        string selectedAnswer
        boolean isCorrect
    }

    RESULTS {
        string resultId PK
        string attemptId FK
        number correctCount
        number incorrectCount
        number unansweredCount
        number rawScore
        number accuracy
    }

    QUESTION_SNAPSHOTS {
        string snapshotId PK
        string attemptId FK
        string questionId
        json questionContent
    }
```

The actual implementation may store multiple responses or snapshots in a structured array, but the logical relationships must remain clear.

## 5.3 Repository Pattern

Use repositories to isolate database operations.

Recommended repositories:

- `AttemptRepository.js`
- `ResponseRepository.js`
- `ResultsRepository.js`
- `SnapshotRepository.js`
- `SettingsRepository.js`

Example conceptual interface:

```javascript
class AttemptRepository {
  async create(attempt) {}
  async getById(attemptId) {}
  async getActiveAttempts() {}
  async update(attemptId, updates) {}
  async delete(attemptId) {}
}
```

These are interface examples, not instructions to implement empty methods.

Repositories should expose asynchronous methods and should not return raw IndexedDB transaction objects to UI components.

Normal attempt updates and response writes are restricted to in-progress attempts. Practice
completion and its pending result are committed in one `ResultsRepository` transaction; completed
attempts cannot be resumed or changed through the practice workflow.

## 5.4 Data Integrity

The database implementation must:

- Use stable IDs.
- Handle failed writes.
- Avoid silently overwriting historical records.
- Support database version upgrades.
- Run versioned migrations that preserve existing learner data.
- Test migrations against previous database versions.
- Never silently reset the database after an upgrade failure.
- Maintain consistent relationships.
- Use transactions for operations that must succeed together.

For example, finalizing an attempt should coordinate response persistence and result creation so that the application does not record a completed attempt without its corresponding result.

---

# 6. Application State Architecture

## 6.1 State Categories

The application should distinguish between three categories.

**A. Persistent State**

Stored in IndexedDB or LocalStorage according to its single authoritative owner.

Examples:

- Learning preferences in IndexedDB.
- Theme and sidebar state in LocalStorage.
- Examination attempts.
- Responses.
- Results.
- Question snapshots.

**B. Session State**

Temporary state belonging to an active practice or examination session.

Examples:

- Current question index.
- Selected answers.
- Flagged questions.
- Current section.
- Remaining time derived from the deadline.

Session state should be persisted when it represents recoverable examination progress.

**C. UI State**

Temporary presentation state.

Examples:

- Whether a modal is open.
- Active navigation item.
- Dropdown visibility.
- Temporary loading indicators.

UI state should generally not be persisted.

## 6.2 State Ownership

Each important state must have one clear owner.

| State | Owner |
|---|---|
| Active attempt | TestEngine or PracticeEngine |
| Current question | Session engine |
| Selected answers | Session engine |
| Flagged questions | TestEngine |
| Examination deadline | TestEngine |
| User preferences | SettingsController and settings service |
| Historical performance | AnalyticsEngine |
| Modal visibility | Relevant UI component |

Avoid maintaining independent copies of the same active examination state in several components.

## 6.3 State Update Flow

When a learner selects an answer:

1. The question component emits an interaction.
2. The active page forwards the selection to the appropriate controller.
3. The controller invokes the relevant engine.
4. The engine updates session state.
5. The service persists the response when required.
6. The page receives the updated state.
7. The interface renders the new answer status.

If persistence fails, the application must communicate that the change was not successfully saved. It must not silently claim that progress is protected.

---

# 7. Examination Engine Architecture

The examination engine is one of the most critical parts of the application.

## 7.1 Attempt Lifecycle

Supported modes:

- `practice`
- `section-test`
- `full-test`

Supported statuses:

- `in-progress`
- `completed`
- `abandoned`

Individual section statuses are `not-started`, `in-progress`, `submitted`, and `timed-out`. Submitted and timed-out sections cannot be reopened.

Conceptual lifecycle:

```mermaid
flowchart TD
    A[Select Test] --> B{Question Set Complete?}
    B -->|No| C[Show Unavailable]
    B -->|Yes| D[Display Instructions]
    D --> E[Create Attempt]
    E --> F[Start Section]
    F --> G[Answer Questions]
    G --> H{Section Deadline Reached?}
    H -->|No| I{Submit Section?}
    I -->|No| G
    I -->|Yes| J[Finalize Section]
    H -->|Yes| J
    J --> K{More Sections?}
    K -->|Yes| L[Start Next Section]
    L --> G
    K -->|No| M[Calculate Results]
    M --> N[Save Results]
    N --> O[Display Results]
```

## 7.2 Timer Architecture

The engine must use an absolute deadline timestamp.

For example:

```javascript
const deadline = Date.now() + durationMilliseconds;
```

Remaining time is derived from:

```javascript
const remaining = Math.max(0, deadline - Date.now());
```

Do not rely on a counter that simply decreases once per second. Such counters can drift or reset when the page is refreshed or suspended.

The interface may update the visible timer every second, but the deadline remains the authoritative source.

## 7.3 Section Locking

When a section is submitted:

- Its responses are finalized.
- Its result is calculated.
- Its status becomes submitted.
- Its answers cannot be changed.
- The next section may begin.

The application must validate these rules in the examination engine, not merely disable UI controls.

## 7.4 Recovery

When an application is reopened:

1. Find attempts with `in-progress` status.
2. Determine whether the attempt is recoverable.
3. Reconstruct the saved session.
4. Check the current deadline.
5. Resume or finalize the expired section.
6. Present the learner with a clear recovery message.

The application should not promise recovery if the browser has deleted the underlying data or the storage operation failed.

---

# 8. Practice Engine Architecture

Practice Mode shares question content and selected UI components with the examination engine, but its behavior is different.

## 8.1 Practice Workflow

```mermaid
flowchart TD
    A[Open Practice Center] --> B[Select Practice Mode]
    B --> C[Configure Session]
    C --> D[Retrieve Matching Questions]
    D --> E[Create Practice Attempt]
    E --> F[Display Question]
    F --> G[Submit Answer]
    G --> H[Evaluate Answer]
    H --> I[Show Feedback and Explanation]
    I --> J{More Questions?}
    J -->|Yes| F
    J -->|No| K[Calculate Summary]
    K --> L[Save Results]
    L --> M[Recommend Next Practice]
```

## 8.2 Differences from Examination Mode

| Feature | Practice Mode | Examination Mode |
|---|---|---|
| Immediate feedback | Yes | No |
| Explanation during session | Yes | No |
| Audio replay | Yes | No |
| Transcript access | Yes | No |
| Optional time limit | Yes | Fixed standard duration |
| Question count | Flexible | Standard examination count |
| Flagging | Optional | Yes |
| Answer changes | Configurable | Allowed before submission |
| Result review | Yes | After submission |

The shared question component may support both modes, but the active session mode must control its behavior.

---

# 9. Question Content Architecture

## 9.1 Content Separation

Question data must remain separate from application code.

The application should load approved content through `QuestionService.js` and resolve audio metadata through `AudioService.js`.

Recommended content categories:

```text
src/data/
├── questions/
│   ├── approved/
│   │   ├── listening/
│   │   ├── structure/
│   │   ├── written-expression/
│   │   └── reading/
│   └── question-bank.json
├── passages/
├── test-sets/
└── configurations/
```

## 9.2 Reading Passage Relationships

A passage should be stored independently and referenced by multiple questions.

Conceptual example:

```json
{
  "passageId": "READ-PASS-001",
  "title": "The Development of Urban Transportation",
  "content": "Original reading passage content...",
  "topic": "urban-development",
  "licensing": {
    "license": "CC-BY-4.0",
    "creator": "Project contributors",
    "source": null,
    "attributionText": "Created by project contributors.",
    "modifications": null
  }
}
```

Questions reference the passage using `passageId`.

## 9.3 Listening Audio Relationships

Audio recordings should be stored separately from questions.

A single audio recording may be associated with multiple questions.

Audio metadata should include:

- Audio ID.
- File path.
- Audio type.
- Associated question IDs.
- Transcript reference.

## 9.4 Test-Set Manifests

Test sets must reference explicit question IDs.

A test set must never rely on random question selection to create a standard Full Test.

This guarantees predictable test composition and prevents accidental question duplication.

Manifest file `schemaVersion` and individual test-set `version` are separate: the former tracks
the file structure, while the latter tracks a set's content revision. Practice manifests can be
smaller and untimed; computed readiness never converts a practice set into a standard exam.

---

# 10. Scoring and Analytics Architecture

## 10.1 Scoring Flow

```mermaid
flowchart TD
    A[Completed Attempt] --> B[Retrieve Responses]
    B --> C[Retrieve Question Snapshots]
    C --> D[Evaluate Answers]
    D --> E[Calculate Raw Score]
    E --> F[Calculate Accuracy]
    F --> G[Generate Section and Topic Summary]
    G --> H[Save Results]
```

Scoring must use the question snapshots associated with the attempt wherever historical answer evaluation is required.

## 10.2 Analytics Flow

```mermaid
flowchart TD
    A[Historical Attempts] --> B[Retrieve Completed Responses]
    B --> C[Group by Section and Topic]
    C --> D[Calculate Accuracy and Trends]
    D --> E[Apply Minimum Evidence Threshold]
    E --> F[Identify Learning Priorities]
    F --> G[Generate Recommendations]
    G --> H[Dashboard and Progress UI]
```

Analytics should distinguish:

- Practice attempts.
- Section Tests.
- Full Tests.

The system should not mix all performance data into a single score without identifying the session type.

---

# 11. Error Handling and Reliability

The application must handle expected failures explicitly.

## 11.1 Error Categories

| Category | Example | Expected behavior |
|---|---|---|
| Content error | Invalid JSON | Report content-loading failure |
| Missing asset | Audio file unavailable | Display clear audio error |
| Database error | IndexedDB write failure | Notify user that data was not saved |
| Recovery error | Invalid saved attempt | Offer safe recovery or restart |
| Import error | Invalid backup file | Reject before applying changes |
| Routing error | Unknown route | Display fallback page |
| Configuration error | Incomplete test set | Prevent examination start |

## 11.2 Logging

Use structured console logging during development.

Avoid exposing sensitive or unnecessary information in production logs.

Errors that affect user data or examination integrity must be communicated clearly in the interface.

## 11.3 Data-Saving Feedback

The application should distinguish between:

- Saved successfully.
- Saving in progress.
- Save failed.
- Storage unavailable.

Never display a successful-save indicator before the underlying operation has succeeded.

---

# 12. Security and Privacy Considerations

Although the application does not have a backend, it must still follow reasonable security and privacy practices.

Requirements:

- Do not store passwords or authentication credentials.
- Do not collect unnecessary personal information.
- Validate imported JSON.
- Avoid inserting untrusted content using unsafe HTML injection.
- Avoid loading unapproved content.
- Do not claim that bundled answer keys are secret.
- Provide clear information about local browser storage.
- Use HTTPS through GitHub Pages.
- Avoid unnecessary third-party tracking.

The application should remain usable without creating an account.

---

# 13. Routing Architecture

Use a lightweight hash-based router.

Example routes:

```text
#/dashboard
#/test
#/test/instructions
#/test/session/:attemptId
#/practice
#/practice/session/:attemptId
#/results/:attemptId
#/progress
#/history
#/settings
```

The router should:

- Resolve supported routes.
- Handle navigation changes.
- Support browser back and forward.
- Provide a fallback for unknown routes.
- Preserve compatibility with GitHub Pages.

Navigation between pages must not accidentally destroy an active examination session.

---

# 14. Deployment Architecture

## 14.1 Hosting

The initial release will use GitHub Pages.

No server-side application is required.

## 14.2 Build Process

Vite will generate static production files.

The application must be configured to use the repository's GitHub Pages base path.

## 14.3 Deployment Pipeline

```mermaid
flowchart TD
    A[Push to GitHub] --> B[GitHub Actions]
    B --> C[Install Dependencies]
    C --> D[Run ESLint]
    D --> E[Validate Questions]
    E --> F[Run Vitest]
    F --> G[Build Application]
    G --> H{All Checks Pass?}
    H -->|No| I[Stop Deployment]
    H -->|Yes| J[Deploy to GitHub Pages]
```

Deployment must only proceed after the required quality checks pass.

---

# 15. Architecture Testing Requirements

The architecture should support independent testing of the most important modules.

| Module | Primary test focus |
|---|---|
| QuestionService | Question loading and filtering |
| PracticeEngine | Practice session behavior |
| TestEngine | Examination lifecycle and timer rules |
| ScoringEngine | Correct scoring calculations |
| AnalyticsEngine | Historical aggregation |
| RecommendationEngine | Weakness classification |
| AttemptService | Persistence and recovery |
| Database repositories | CRUD and transaction behavior |
| ExportService | Backup validation and restoration |
| Router | Route resolution and navigation |

Use Vitest for unit and integration tests.

Browser-level testing can be expanded later with Playwright.

---

# 16. Architectural Decisions and Deferred Features

The following decisions are fixed for the initial release:

| Decision | Selected approach |
|---|---|
| Frontend framework | Vanilla JavaScript |
| Module system | ES Modules |
| Build tool | Vite |
| Application architecture | Modular layered architecture |
| Persistence | IndexedDB |
| IndexedDB helper | idb |
| Interface preferences | LocalStorage |
| Content format | JSON |
| Routing | Hash-based |
| Hosting | GitHub Pages |
| Backend | None |
| Initial scoring | Raw scores |
| Testing | Vitest |
| CI/CD | GitHub Actions |

Deferred:

- React or another frontend framework.
- Backend and API services.
- User authentication.
- Cloud synchronization.
- Official scaled-score conversion without verified data.
- Advanced browser automation.
- Server-side answer-key protection.

---

# 17. Implementation Guidelines

When implementing this architecture:

1. Follow `docs/requirements.md`.
2. Treat this document as the architectural reference.
3. Implement one development phase at a time.
4. Avoid creating unnecessary abstractions.
5. Keep business logic independent from presentation wherever practical.
6. Use repositories for persistent data operations.
7. Preserve historical examination data.
8. Test important business rules.
9. Explain architectural changes before implementing them.
10. Do not mark a phase complete without satisfying its acceptance criteria.

The architecture may evolve as implementation reveals practical needs, but changes must be deliberate, justified, and documented.

---

**End of Architecture Specification — Version 1.0**