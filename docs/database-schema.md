# Database Schema and Data Persistence Specification

**Document status:** Initial specification  
**Version:** 1.0  
**Related documents:**
- `docs/requirements.md`
- `docs/architecture.md`
- `docs/question-schema.md`

---

# 1. Purpose and Scope

## 1.1 Purpose

This document defines the database architecture, IndexedDB object stores, data structures, relationships, persistence rules, recovery mechanisms, and backup procedures for the TOEFL ITP Level 1 Learning and Simulation Application.

The database must support:

- Practice session records.
- Examination attempts.
- Individual question responses.
- Examination results.
- Historical question snapshots.
- Examination interruption and recovery.
- User preferences.
- Data export and restoration.

## 1.2 Storage Principles

The application follows these principles:

1. IndexedDB is the primary storage mechanism.
2. LocalStorage is reserved for small interface preferences.
3. Examination progress must be saved frequently.
4. Historical examination records must remain consistent.
5. Database operations must be asynchronous.
6. Failed writes must be communicated to the user.
7. Historical question snapshots must be preserved.
8. Database upgrades must preserve existing user data whenever possible.
9. Users must be able to export and restore their learning data.

## 1.3 Technology

| Component | Technology |
|---|---|
| Primary database | IndexedDB |
| IndexedDB helper | `idb` |
| Preferences | LocalStorage |
| Backup format | JSON |
| Database access | Repository pattern |
| Database versioning | IndexedDB version upgrades |

No backend database is required for the initial release.

---

# 2. Storage Architecture

## 2.1 Storage Overview

The application uses two browser storage mechanisms.

| Storage | Responsibility | Examples |
|---|---|---|
| IndexedDB | Persistent learning and examination data | Attempts, responses, results, snapshots, learning preferences |
| LocalStorage | Lightweight interface preferences | Theme, sidebar state |

Static question content, reading passages, and audio metadata remain in the application's production files. They should not be copied into IndexedDB as part of normal operation.

Historical question snapshots are an exception because they preserve the exact content used in previous attempts.

## 2.2 High-Level Data Flow

```mermaid
flowchart TB
    UI[Application Interface]

    subgraph Application["Application and Service Layer"]
        Controllers[Controllers]
        Engines[Practice and Test Engines]
        Services[Attempt and Results Services]
        Repositories[Database Repositories]
    end

    subgraph Storage["Browser Storage"]
        IDB[(IndexedDB)]
        LS[(LocalStorage)]
    end

    subgraph Static["Static Application Content"]
        Questions[Approved Questions]
        Passages[Reading Passages]
        Audio[Listening Assets]
    end

    UI --> Controllers
    Controllers --> Engines
    Engines --> Services
    Services --> Repositories
    Repositories --> IDB
    Controllers --> LS

    Engines --> Questions
    Engines --> Passages
    Engines --> Audio
```

## 2.3 Database Name

Use the following IndexedDB database name:

`toefl-itp-simulation`

The database name should remain stable across application versions.

Do not create a new database name for ordinary schema upgrades.

---

# 3. IndexedDB Database Design

## 3.1 Object Stores

The initial database consists of five object stores.

| Object store | Primary key | Purpose |
|---|---|---|
| `attempts` | `attemptId` | Practice and examination sessions |
| `responses` | `responseId` | Individual question responses |
| `results` | `resultId` | Completed session results |
| `questionSnapshots` | `snapshotId` | Historical question content |
| `settings` | `key` | Persistent application settings |

The stores must be created and upgraded through a centralized database initialization module.

## 3.2 Object Store Relationships

```mermaid
erDiagram
    ATTEMPTS ||--o{ RESPONSES : contains
    ATTEMPTS ||--o| RESULTS : produces
    ATTEMPTS ||--o{ QUESTION_SNAPSHOTS : preserves

    ATTEMPTS {
        string attemptId PK
        string mode
        string section
        string testSetId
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
        boolean isFlagged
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
        number questionVersion
        json questionContent
    }

    SETTINGS {
        string key PK
        json value
    }
```

An attempt may contain multiple responses and snapshots but should produce no more than one final result.

---

# 4. Data Entity Specifications

## 4.1 Attempts

**Object store:** `attempts`

Purpose: Records each practice session, Section Test, and Full Test.

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `attemptId` | String | Yes | Unique attempt identifier |
| `mode` | String | Yes | `practice`, `section-test`, or `full-test` |
| `section` | String/null | Yes | Selected section for practice or Section Test; null for Full Test |
| `testSetId` | String/null | No | Associated examination manifest |
| `status` | String | Yes | Attempt lifecycle status |
| `startedAt` | String | Yes | ISO 8601 start timestamp |
| `completedAt` | String/null | Yes | ISO 8601 completion timestamp |
| `durationSeconds` | Number | No | Actual elapsed duration |
| `questionIds` | Array | Yes | Ordered question IDs |
| `currentQuestionIndex` | Number | Yes | Current question position |
| `currentSection` | String/null | Yes | Current examination section |
| `sections` | Array | Yes | Section-specific examination state |
| `configuration` | Object | Yes | Session configuration |
| `createdAt` | String | Yes | Record creation timestamp |
| `updatedAt` | String | Yes | Last update timestamp |
| `schemaVersion` | Number | Yes | Attempt record schema version |

### Supported Modes

```json
[
  "practice",
  "section-test",
  "full-test"
]
```

### Supported Statuses

```json
[
  "in-progress",
  "completed",
  "abandoned"
]
```

### Example: Practice Attempt

```json
{
  "attemptId": "ATT-20261221-001",
  "mode": "practice",
  "section": "structure-written-expression",
  "testSetId": null,
  "status": "completed",
  "startedAt": "2026-12-21T10:00:00Z",
  "completedAt": "2026-12-21T10:12:30Z",
  "durationSeconds": 750,
  "questionIds": [
    "STR-0001",
    "STR-0002"
  ],
  "currentQuestionIndex": 1,
  "currentSection": null,
  "sections": [],
  "configuration": {
    "practiceMode": "topic-based",
    "topic": "subject-verb-agreement",
    "difficulty": "beginner",
    "questionCount": 2,
    "timeLimitSeconds": null
  },
  "createdAt": "2026-12-21T10:00:00Z",
  "updatedAt": "2026-12-21T10:12:30Z",
  "schemaVersion": 1
}
```

### Example: Full Test Attempt

```json
{
  "attemptId": "ATT-20261222-001",
  "mode": "full-test",
  "section": null,
  "testSetId": "FULL-001",
  "status": "in-progress",
  "startedAt": "2026-12-22T02:00:00Z",
  "completedAt": null,
  "durationSeconds": 0,
  "questionIds": [
    "LIS-0001",
    "STR-0001",
    "REA-0001"
  ],
  "currentQuestionIndex": 0,
  "currentSection": "listening-comprehension",
  "sections": [
    {
      "section": "listening-comprehension",
      "questionIds": [
        "LIS-0001"
      ],
      "status": "in-progress",
      "startedAt": "2026-12-22T02:00:00Z",
      "deadlineAt": 1797906900000,
      "submittedAt": null
    },
    {
      "section": "structure-written-expression",
      "questionIds": [
        "STR-0001"
      ],
      "status": "not-started",
      "startedAt": null,
      "deadlineAt": null,
      "submittedAt": null
    },
    {
      "section": "reading-comprehension",
      "questionIds": [
        "REA-0001"
      ],
      "status": "not-started",
      "startedAt": null,
      "deadlineAt": null,
      "submittedAt": null
    }
  ],
  "configuration": {
    "testSetId": "FULL-001",
    "isStandardDuration": true
  },
  "createdAt": "2026-12-22T02:00:00Z",
  "updatedAt": "2026-12-22T02:00:00Z",
  "schemaVersion": 1
}
```

The question IDs above are illustrative. A production Full Test must contain all 140 questions.

### Section State Fields

| Field | Type | Description |
|---|---|---|
| `section` | String | Examination section |
| `questionIds` | Array | Ordered questions for the section |
| `status` | String | `not-started`, `in-progress`, `submitted`, or `timed-out` |
| `startedAt` | String/null | Section start time |
| `deadlineAt` | Number/null | Absolute deadline in Unix milliseconds |
| `submittedAt` | String/null | Section submission timestamp |

The `deadlineAt` field is authoritative for examination timing.

The visible countdown must be calculated from the deadline rather than treated as the authoritative stored value.

Submitted and timed-out sections cannot be reopened. A Full Test attempt becomes `completed` only after all required sections are `submitted` or `timed-out`.

---

## 4.2 Responses

**Object store:** `responses`

Purpose: Stores the learner's response to each question.

A response belongs to one attempt and one question.

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `responseId` | String | Yes | Unique response identifier |
| `attemptId` | String | Yes | Parent attempt |
| `questionId` | String | Yes | Referenced question |
| `questionVersion` | Number | Yes | Question version used |
| `selectedAnswer` | String/null | Yes | Selected option or segment |
| `isCorrect` | Boolean/null | Yes | Evaluation result |
| `isFlagged` | Boolean | Yes | Whether the question is flagged |
| `answeredAt` | String/null | Yes | Answer timestamp |
| `updatedAt` | String | Yes | Last update timestamp |
| `schemaVersion` | Number | Yes | Response record version |

### Example

```json
{
  "responseId": "RES-20261221-001",
  "attemptId": "ATT-20261221-001",
  "questionId": "STR-0001",
  "questionVersion": 1,
  "selectedAnswer": "B",
  "isCorrect": true,
  "isFlagged": false,
  "answeredAt": "2026-12-21T10:05:00Z",
  "updatedAt": "2026-12-21T10:05:00Z",
  "schemaVersion": 1
}
```

### Unanswered Response

Unanswered questions must be represented explicitly.

```json
{
  "responseId": "RES-20261221-002",
  "attemptId": "ATT-20261221-001",
  "questionId": "STR-0002",
  "questionVersion": 1,
  "selectedAnswer": null,
  "isCorrect": null,
  "isFlagged": false,
  "answeredAt": null,
  "updatedAt": "2026-12-21T10:12:30Z",
  "schemaVersion": 1
}
```

Rules:

1. `selectedAnswer: null` means the question is unanswered.
2. An unanswered question must not automatically be stored as incorrect.
3. `isCorrect` remains null until an answer is evaluated or the attempt is finalized.
4. Changing an answer must update the existing response record rather than create duplicate responses.
5. A response cannot be modified after its examination section is submitted.

### Response Uniqueness

The database must enforce one response per question per attempt.

Use a unique compound index on:

`[attemptId, questionId]`

This prevents duplicate response records even if multiple save operations occur.

---

## 4.3 Results

**Object store:** `results`

Purpose: Stores completion information and, when available, the performance summary for an attempt.

Each completed attempt should produce exactly one result record.

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `resultId` | String | Yes | Unique result identifier |
| `attemptId` | String | Yes | Associated attempt |
| `mode` | String | Yes | Session type |
| `section` | String/null | Yes | Selected section, if applicable |
| `completedAt` | String | Yes | Completion timestamp |
| `durationSeconds` | Number | Yes | Actual elapsed duration |
| `answeredCount` | Number | Yes | Questions with a selected answer |
| `unansweredCount` | Number | Yes | Unanswered questions |
| `totalQuestions` | Number | Yes | Total questions |
| `scoringStatus` | String | Yes | `pending` or `scored` |
| `correctCount` | Number/null | Yes | Correct responses; `null` while scoring is pending |
| `incorrectCount` | Number/null | Yes | Incorrect responses; `null` while scoring is pending |
| `rawScore` | Number/null | Yes | Correct-answer count; `null` while scoring is pending |
| `accuracy` | Number/null | Yes | Correct / total × 100; `null` while scoring is pending |
| `attemptedAccuracy` | Number/null | Yes | Correct / answered × 100; null while pending or when no questions were answered |
| `sectionResults` | Array | Yes | Section-level performance |
| `topicResults` | Array | Yes | Topic-level performance |
| `scoreType` | String | Yes | Identifies the scoring basis |
| `schemaVersion` | Number | Yes | Result record schema version; new records use version 2 |

### Completion-only Results

A practice attempt can be completed before answer evaluation is implemented. Its final result
records completion and response counts without claiming a score:

```json
{
  "resultId": "RES-ATT-20261221-001",
  "attemptId": "ATT-20261221-001",
  "mode": "practice",
  "section": "structure-written-expression",
  "completedAt": "2026-12-21T10:12:30Z",
  "durationSeconds": 750,
  "answeredCount": 1,
  "unansweredCount": 1,
  "totalQuestions": 2,
  "scoringStatus": "pending",
  "correctCount": null,
  "incorrectCount": null,
  "rawScore": null,
  "accuracy": null,
  "attemptedAccuracy": null,
  "sectionResults": [],
  "topicResults": [],
  "scoreType": "raw",
  "schemaVersion": 2
}
```

Pending score fields are unknown, not zero. Consumers must check `scoringStatus` and must never
interpret a `null` score as zero. `scoreType: "raw"` identifies the scoring basis intended when
scoring becomes available; it does not mean that a pending result has a raw score.

### Example

```json
{
  "resultId": "RES-ATT-20261221-001",
  "attemptId": "ATT-20261221-001",
  "mode": "practice",
  "section": "structure-written-expression",
  "completedAt": "2026-12-21T10:12:30Z",
  "durationSeconds": 750,
  "answeredCount": 1,
  "correctCount": 1,
  "incorrectCount": 0,
  "unansweredCount": 1,
  "totalQuestions": 2,
  "scoringStatus": "scored",
  "rawScore": 1,
  "accuracy": 50,
  "attemptedAccuracy": 100,
  "sectionResults": [
    {
      "section": "structure-written-expression",
      "correctCount": 1,
      "incorrectCount": 0,
      "unansweredCount": 1,
      "totalQuestions": 2,
      "rawScore": 1,
      "accuracy": 50
    }
  ],
  "topicResults": [
    {
      "topic": "subject-verb-agreement",
      "correctCount": 1,
      "incorrectCount": 0,
      "unansweredCount": 1,
      "totalQuestions": 2,
      "accuracy": 50
    }
  ],
  "scoreType": "raw",
  "schemaVersion": 2
}
```

The result record schema is versioned independently from the IndexedDB database version. Existing
version 1 result records remain unchanged; new completion-only and scored result records use version
2.

The example uses two questions for illustration only.

### Result Rules

1. A result is created atomically when an attempt is finalized.
2. An attempt must not generate duplicate final results.
3. Results must be based on the responses and question snapshots associated with that attempt.
4. A completion-only result uses `scoringStatus: "pending"` and stores `null` for correctness counts,
   raw score, and accuracy. Its answered, unanswered, and total counts remain accurate.
5. When scoring is later introduced, update the existing pending result in place and set
   `scoringStatus: "scored"`; do not create a second result.
6. Raw scores must remain separate from any future scaled-score estimates.
7. Historical results must not change when the current question bank is updated.
8. Accuracy must use the total question count as its denominator.
9. Attempted accuracy must use only answered questions as its denominator.

If no questions were answered, attempted accuracy should be stored as null rather than dividing by zero.

### Score Type

Initial allowed value:

`raw`

Future scoring types must be introduced through an explicit schema and scoring specification update.

---

## 4.4 Question Snapshots

**Object store:** `questionSnapshots`

Purpose: Preserves the exact question content associated with an attempt.

This store is essential for historical integrity.

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `snapshotId` | String | Yes | Unique snapshot identifier |
| `attemptId` | String | Yes | Associated attempt |
| `questionId` | String | Yes | Original question identifier |
| `questionVersion` | Number | Yes | Original question version |
| `examSection` | String | Yes | Examination section |
| `category` | String | Yes | Learning category |
| `questionType` | String | Yes | Question format |
| `questionContent` | Object | Yes | Complete question content |
| `capturedAt` | String | Yes | Snapshot creation timestamp |
| `schemaVersion` | Number | Yes | Snapshot record version |

### Example

```json
{
  "snapshotId": "SNP-ATT-20261221-001",
  "attemptId": "ATT-20261221-001",
  "questionId": "STR-0001",
  "questionVersion": 1,
  "examSection": "structure-written-expression",
  "category": "structure",
  "questionType": "sentence-completion",
  "questionContent": {
    "question": "The students in the classroom _____ preparing for the examination.",
    "options": {
      "A": "is",
      "B": "are",
      "C": "was",
      "D": "be"
    },
    "correctAnswer": "B",
    "explanation": "The subject is 'students', which is plural.",
    "learningPoint": "A plural subject requires a plural verb.",
    "licensing": {
      "license": "CC-BY-4.0",
      "creator": "Project contributors",
      "source": null,
      "attributionText": "Created by project contributors.",
      "modifications": null
    }
  },
  "capturedAt": "2026-12-21T10:00:00Z",
  "schemaVersion": 1
}
```

The snapshot must contain all information required to reconstruct the historical question.

For Listening, this includes the relevant audio reference and transcript metadata.

For Reading, this includes the passage content used in the attempt.

The immutable shared-content copy is stored as `questionContent.sharedContent.audioGroup` or
`questionContent.sharedContent.passage`; it includes the source entity's `version` and licensing
metadata. For Listening snapshots, retain the original `audioFile` path and all audio-group
metadata, including transcript, version, and licensing.

Published audio assets must never be overwritten or modified at an existing path. A revised
recording must use a new versioned asset path and an incremented audio-group version. Apply the
same immutable-path policy to any externally stored asset referenced by historical snapshots.
Audio binaries remain static application assets and do not need to be copied into IndexedDB
snapshots for the MVP.

Historical snapshots must not depend on the current production question bank.

### Snapshot Uniqueness

Use a unique compound index on:

`[attemptId, questionId]`

A question must have no more than one snapshot within the same attempt.

Create the complete ordered snapshot set for an in-progress attempt in one read/write transaction.
The snapshot question IDs must exactly match the attempt's saved `questionIds` order. Do not update
snapshots or add missing snapshots after the attempt is completed.

---

## 4.5 Settings

**Object store:** `settings`

Purpose: Stores persistent application settings that belong in IndexedDB.

The store is the authoritative location for learning preferences, including `defaultDifficulty` and `defaultQuestionCount`. These settings are included in backups. Do not keep duplicate authoritative copies in LocalStorage.

### Fields

| Field | Type | Description |
|---|---|---|
| `key` | String | Setting identifier |
| `value` | Any supported structured value | Setting data |
| `updatedAt` | String | Last update timestamp |

Example:

```json
{
  "key": "learningPreferences",
  "value": {
    "defaultDifficulty": "beginner",
    "defaultQuestionCount": 10
  },
  "updatedAt": "2026-12-21T10:00:00Z"
}
```

Use a key-value structure so that additional preferences can be introduced without requiring unnecessary database changes.

---

# 5. IndexedDB Indexes

Indexes are necessary to retrieve records efficiently.

The initial index definitions should be:

| Object store | Index | Type | Purpose |
|---|---|---|---|
| `attempts` | `status` | Non-unique | Find active attempts |
| `attempts` | `mode` | Non-unique | Filter practice and examination attempts |
| `attempts` | `startedAt` | Non-unique | Sort attempts by date |
| `attempts` | `status_startedAt` | Non-unique compound | Retrieve active or recent attempts |
| `responses` | `attemptId` | Non-unique | Retrieve responses for an attempt |
| `responses` | `attemptId_questionId` | Unique compound | Prevent duplicate responses |
| `responses` | `questionId` | Non-unique | Analyze performance by question |
| `results` | `attemptId` | Unique | Retrieve the result for an attempt |
| `results` | `completedAt` | Non-unique | Retrieve historical results |
| `results` | `mode_completedAt` | Non-unique compound | Filter results by mode and date |
| `questionSnapshots` | `attemptId` | Non-unique | Retrieve snapshots for an attempt |
| `questionSnapshots` | `attemptId_questionId` | Unique compound | Prevent duplicate snapshots |

Indexes should be created during database initialization and upgrades.

Avoid adding indexes that are not used by actual queries.

---

# 6. Database Initialization and Versioning

## 6.1 Initial Database Version

Initial database version:

`1`

The database service should initialize the database before application features that require persistence become available.

## 6.2 Recommended Implementation

Use the `idb` package.

Conceptual implementation:

```javascript
import { openDB } from "idb";

const DB_NAME = "toefl-itp-simulation";
const DB_VERSION = 1;

export async function initializeDatabase() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, newVersion, transaction) {
      if (oldVersion < 1) {
        const attempts = db.createObjectStore("attempts", {
          keyPath: "attemptId"
        });

        attempts.createIndex("status", "status");
        attempts.createIndex("mode", "mode");
        attempts.createIndex("startedAt", "startedAt");
        attempts.createIndex(
          "status_startedAt",
          ["status", "startedAt"]
        );

        const responses = db.createObjectStore("responses", {
          keyPath: "responseId"
        });

        responses.createIndex("attemptId", "attemptId");
        responses.createIndex(
          "attemptId_questionId",
          ["attemptId", "questionId"],
          { unique: true }
        );
        responses.createIndex("questionId", "questionId");

        const results = db.createObjectStore("results", {
          keyPath: "resultId"
        });

        results.createIndex("attemptId", "attemptId", {
          unique: true
        });
        results.createIndex("completedAt", "completedAt");
        results.createIndex(
          "mode_completedAt",
          ["mode", "completedAt"]
        );

        const snapshots = db.createObjectStore(
          "questionSnapshots",
          {
            keyPath: "snapshotId"
          }
        );

        snapshots.createIndex("attemptId", "attemptId");
        snapshots.createIndex(
          "attemptId_questionId",
          ["attemptId", "questionId"],
          { unique: true }
        );

        db.createObjectStore("settings", {
          keyPath: "key"
        });
      }
    }
  });
}
```

This is an initial implementation reference. Repository operations, error handling, and migration logic should be implemented in their appropriate modules.

## 6.3 Future Database Upgrades

The schema is managed by a central, ordered migration list. The initial migration creates stores and indexes only when absent; it never deletes or recreates existing stores. The current schema is version 1. Future changes must add a migration for every incremented version:

1. Increment the database version.
2. Add migration logic in the upgrade callback.
3. Preserve existing records.
4. Test upgrades using representative previous-version data.
5. Verify that existing examination attempts remain readable.
6. Test migrations against every previously released database version that may be installed in a browser.

Never delete and recreate the entire database merely to introduce a new schema version.
Never silently reset an existing database after an upgrade failure.

## 6.4 Blocked Upgrades

If another application tab prevents a database upgrade:

- Notify the user that another tab may need to be closed or refreshed.
- Handle the blocked upgrade event.
- Avoid silently deleting existing data.

The application should also close database connections appropriately when a version change is requested.

---

# 7. Data Persistence and Transaction Rules

## 7.1 General Persistence Rules

All database operations must be asynchronous.

UI components must not access IndexedDB directly.

Database operations must go through repositories and application services.

Every important write operation must provide a clear success or failure result.

## 7.2 Examination Persistence

During an examination, persist:

- Selected answers.
- Flagged-question states.
- Current question position.
- Current section.
- Section deadline.
- Section status.
- Attempt status.

The application should save changes immediately after relevant user actions.

Do not wait until the examination is completed to save all responses.

## 7.3 Checkpoint Strategy

In addition to immediate saves, the application should periodically checkpoint examination state.

Recommended behavior:

- Save after every answer change.
- Save after every flag change.
- Save after question navigation when needed to preserve current position.
- Save after section transitions.
- Save when an examination is submitted.
- Periodically checkpoint active examination state, approximately every 30 seconds.

The checkpoint interval is supplementary. It must not replace immediate persistence of important user actions.

## 7.4 Transaction Requirements

Use IndexedDB transactions when multiple related changes must succeed together.

For example, finalizing an attempt should coordinate:

1. Final response updates.
2. Result creation.
3. Attempt status update.
4. Completion timestamp.

These changes should be committed together wherever practical.

If the transaction fails, the application must not report that the attempt has been successfully finalized.

Avoid performing lengthy computations or unrelated asynchronous work inside an open IndexedDB transaction. Complete calculations before starting the transaction where possible.

## 7.5 Idempotency

Operations that may be retried should be designed to avoid duplicate records.

Examples:

- Saving an existing response updates its existing record.
- Finalizing an attempt does not create multiple results.
- Snapshot creation checks the unique attempt/question relationship.
- Import operations must not duplicate records accidentally.

The database should use unique indexes as an additional safeguard.

---

# 8. Examination Recovery and Timer Persistence

## 8.1 Recovery Objective

The application must support recovery when a learner:

- Refreshes the browser.
- Accidentally closes a tab.
- Reopens the application.
- Experiences a browser interruption.
- Returns to an examination that has not yet expired.

Recovery depends on the saved IndexedDB records remaining available.

## 8.2 Deadline-Based Timing

The examination engine must store an absolute deadline timestamp.

Example:

```javascript
const deadlineAt = Date.now() + durationMilliseconds;
```

Remaining time:

```javascript
const remainingMilliseconds = Math.max(
  0,
  deadlineAt - Date.now()
);
```

The visible countdown may update every second, but it must always derive from the deadline.

Do not store only a decreasing remaining-seconds counter.

## 8.3 Recovery Procedure

On application initialization:

1. Initialize IndexedDB.
2. Retrieve attempts with `in-progress` status.
3. Identify recoverable attempts.
4. Retrieve their responses and question snapshots.
5. Reconstruct the active session.
6. Inspect the current section deadline.
7. Resume if time remains.
8. Automatically finalize an expired section if its deadline has passed.
9. Present a clear recovery message.

## 8.4 Section Recovery Rules

For a Full Test:

- A submitted section remains locked.
- A section that has not started must not receive a running timer.
- The active section resumes using its original deadline.
- An expired active section must be finalized.
- The application proceeds according to the defined examination sequence.

## 8.5 Multiple Active Attempts

The application should prevent multiple simultaneous examination attempts.

Only one active examination should be permitted at a time.

Practice sessions may be managed separately, but the application should avoid creating confusing overlapping sessions.

If multiple active examination records are found due to an interruption or data inconsistency, the application must not silently discard them. It should apply a documented recovery procedure and inform the user.

## 8.6 Recovery Limitations

The application cannot guarantee recovery when:

- Browser storage has been cleared.
- IndexedDB data has been deleted or corrupted.
- The browser refuses storage access.
- A write operation failed before the interruption.
- The device loses power before pending data is committed.

The application must communicate these limitations honestly.

---

# 9. Result Finalization and Historical Integrity

## 9.1 Finalization Sequence

When an examination or practice session is completed:

1. Retrieve all relevant responses.
2. Retrieve historical question snapshots.
3. Evaluate responses.
4. Calculate raw scores.
5. Calculate accuracy and other performance indicators.
6. Generate section and topic summaries.
7. Save the result.
8. Update the attempt status.
9. Display the completed result.

The final database updates must be coordinated transactionally.

## 9.2 Result Immutability

Once an attempt is completed:

- Its responses must not be edited through normal application workflows.
- Its result must not be silently recalculated using revised questions.
- Its historical question snapshots must remain unchanged.
- Its completion timestamp must remain preserved.

If a future application version introduces a scoring correction, it must use an explicit migration or recalculation process and retain traceability to the original result.

## 9.3 Abandoned Attempts

An abandoned attempt may retain its responses and snapshots for historical reference.

Abandonment should require an explicit user action or a documented recovery decision.

The application should distinguish between:

- Completed attempts.
- Abandoned attempts.
- Timed-out attempts.
- Attempts still in progress.

---

# 10. LocalStorage Preferences

## 10.1 Purpose

LocalStorage should only contain lightweight application preferences.

It must not be used as the primary store for examination responses or historical results.

## 10.2 Suggested Keys

| Key | Example value | Purpose |
|---|---|---|
| `toefl-theme` | `system` | Appearance preference |
| `toefl-sidebar-collapsed` | `false` | Sidebar state |

## 10.3 LocalStorage Rules

1. Keep stored values small.
2. Validate values when reading them.
3. Provide sensible defaults.
4. Handle unavailable storage.
5. Avoid storing sensitive information.
6. Store interface preferences such as theme and sidebar state only.
7. Do not store learning preferences or the authoritative examination timer here.

The application must remain usable if LocalStorage is unavailable.

---

# 11. Backup and Restore Architecture

## 11.1 Backup Objective

Users must be able to export their learning records and restore them later.

The backup mechanism should protect:

- Attempts.
- Responses.
- Results.
- Question snapshots.
- Learning analytics.
- Supported persistent settings.

The static question bank does not need to be included in the backup.

## 11.2 Backup File Format

Use JSON.

Recommended filename:

`toefl-itp-backup-YYYY-MM-DD.json`

Example structure:

```json
{
  "application": "TOEFL ITP Simulation",
  "backupFormatVersion": 1,
  "exportedAt": "2026-12-21T12:00:00Z",
  "data": {
    "attempts": [],
    "responses": [],
    "results": [],
    "questionSnapshots": [],
    "learningAnalytics": [],
    "settings": []
  }
}
```

The backup format version and the IndexedDB database version are independent. A database migration must not be inferred from a backup format version, and a backup format upgrade must not change the database schema automatically.

## 11.3 Export Rules

1. Retrieve all supported user records.
2. Assemble the backup structure.
3. Include the backup format version.
4. Include the export timestamp.
5. Generate a JSON file.
6. Allow the user to download it.

Export must fail clearly if required data cannot be retrieved.

## 11.4 Import Validation

Before applying imported data, validate:

- Valid JSON syntax.
- Supported backup format version.
- Required top-level fields.
- Valid record structures.
- Unique primary keys.
- Valid attempt references.
- Valid response references.
- Valid result relationships.
- Valid snapshot relationships.
- Supported schema versions.

The import process must not modify existing user data before validation succeeds.

## 11.5 Import Strategy

The initial release should validate a backup completely and then merge records by unique IDs.

This means:

1. Validate the entire backup.
2. Import records whose unique IDs do not already exist.
3. Skip records that are identical to the existing record with the same unique ID.
4. Present conflicting records to the user for resolution.
5. Preserve existing records by default; replace one only when the user explicitly chooses to do so.
6. Apply the resolved import in an IndexedDB transaction.
7. Report success only after the transaction commits.

If validation, conflict resolution, or restoration fails, roll back the import so existing data remains intact. Partial imports are not allowed.

## 11.6 Active Attempt Backup

In-progress attempts should be included in backups.

The backup must preserve:

- Attempt status.
- Question order.
- Selected answers.
- Flags.
- Current question.
- Current section.
- Section deadlines.
- Historical question snapshots.

After restoration, an expired examination must not receive a fresh timer.

---

# 12. Data Deletion and Reset

## 12.1 Reset Progress

The Settings page must allow users to reset their learning progress.

Before deletion:

- Display a clear warning.
- Explain which records will be deleted.
- Require explicit confirmation.

Reset should delete:

- Attempts.
- Responses.
- Results.
- Question snapshots.

User preferences should remain unchanged unless the user explicitly chooses to reset them as well.

## 12.2 Database Deletion

Deleting the entire IndexedDB database should be reserved for an explicit application reset or troubleshooting workflow.

Do not use database deletion as a normal schema upgrade strategy.

## 12.3 Historical Data Retention

The application should not automatically delete completed examination records in the initial release.

Users remain responsible for exporting backups before manually resetting their progress.

---

# 13. Storage Errors and User Feedback

The application must handle storage failures explicitly.

## 13.1 Error Categories

| Error | Expected behavior |
|---|---|
| IndexedDB unavailable | Explain that persistent storage is unavailable |
| Database initialization failure | Prevent persistence-dependent features from starting |
| Write transaction failure | Notify the user that the latest change was not saved |
| Read failure | Display an appropriate loading error |
| Database upgrade blocked | Ask the user to close or refresh other application tabs |
| Import validation failure | Reject the backup without applying changes |
| Export failure | Explain that the backup could not be generated |
| Storage quota exceeded | Explain that available browser storage is insufficient |

## 13.2 Save Status Indicators

The interface should distinguish between:

- Saving.
- Saved successfully.
- Save failed.
- Storage unavailable.

The application must never show a successful-save message before the database operation has completed.

## 13.3 Storage Capacity

IndexedDB has browser-dependent storage limits.

The application should handle quota-related errors gracefully.

Audio recordings should remain static application assets rather than being unnecessarily duplicated in IndexedDB.

---

# 14. Repository Architecture

Database operations must be separated into repository modules.

Recommended structure:

```text
src/
└── database/
    ├── DatabaseService.js
    ├── database-schema.js
    └── repositories/
        ├── AttemptRepository.js
        ├── ResponseRepository.js
        ├── ResultsRepository.js
        ├── SnapshotRepository.js
        └── SettingsRepository.js
```

## 14.1 DatabaseService.js

Responsibilities:

- Initialize IndexedDB.
- Manage the database connection.
- Handle database upgrades.
- Expose the database instance to repositories.
- Handle initialization errors.

## 14.2 AttemptRepository.js

Responsibilities:

- Create attempts.
- Retrieve attempts.
- Retrieve active attempts.
- Update attempt state.
- Retrieve attempt history.
- Delete attempts when requested.

## 14.3 ResponseRepository.js

Responsibilities:

- Create or update responses.
- Retrieve responses by attempt.
- Retrieve responses by question.
- Retrieve flagged questions.
- Prevent duplicate response records.

## 14.4 ResultsRepository.js

Responsibilities:

- Create results.
- Retrieve results by attempt.
- Retrieve historical results.
- Retrieve results by date and mode.

## 14.5 SnapshotRepository.js

Responsibilities:

- Save question snapshots.
- Retrieve snapshots by attempt.
- Retrieve individual historical questions.
- Prevent duplicate snapshots.

## 14.6 SettingsRepository.js

Responsibilities:

- Retrieve persistent settings.
- Create or update settings.
- Delete settings when requested.

Repositories must not contain UI-specific behavior or examination scoring algorithms.

---

# 15. Data Integrity and Consistency Rules

The following rules are mandatory:

1. Every response must reference an existing attempt.
2. Every result must reference an existing attempt.
3. Every snapshot must reference an existing attempt.
4. An attempt must have a stable unique ID.
5. A question must have no more than one response per attempt.
6. A question must have no more than one snapshot per attempt.
7. A completed attempt must have one final result.
8. Unanswered responses must preserve `selectedAnswer: null`.
9. Submitted examination sections must remain immutable.
10. Historical question content must remain unchanged.
11. Database operations involving related records must use appropriate transactions.
12. Failed persistence operations must never be silently treated as successful.
13. New attempts begin in `in-progress`; normal attempt and response updates are rejected after completion.
14. Practice completion writes its final result and changes the attempt to `completed` in one transaction.

Where IndexedDB cannot enforce a relationship directly, repository and service validation must enforce it.

---

# 16. Testing Requirements

Use Vitest for database-related tests.

## 16.1 Database Initialization

- Database opens successfully.
- All required object stores exist.
- Required indexes exist.
- Reopening the database does not erase records.
- Version upgrades preserve existing records.

## 16.2 Repository Operations

- Create, retrieve, update, and delete attempts.
- Create and update responses.
- Prevent duplicate responses.
- Save and retrieve results.
- Save and retrieve snapshots.
- Retrieve active attempts.
- Filter historical records by mode and date.

## 16.3 Examination Recovery

- Recover an active examination.
- Restore selected answers.
- Restore flagged questions.
- Restore the current question.
- Restore the current section.
- Calculate remaining time from the deadline.
- Automatically finalize expired sections.
- Prevent submitted sections from reopening.

## 16.4 Transaction Integrity

- Successful finalization saves all required records.
- Failed finalization does not report success.
- Duplicate finalization does not create duplicate results.
- Failed backup restoration does not silently replace existing data.

## 16.5 Backup and Restore

- Export produces valid JSON.
- Import accepts a valid backup.
- Import rejects malformed JSON.
- Import rejects unsupported versions.
- Import rejects invalid relationships.
- Restore preserves in-progress attempts.
- Restore preserves historical snapshots.

---

# 17. Implementation Checklist

Before considering the database foundation complete:

- [ ] IndexedDB database name established.
- [ ] Initial database version established.
- [ ] Five object stores defined.
- [ ] Required indexes defined.
- [ ] Database initialization implemented.
- [ ] Repository interfaces implemented.
- [ ] Attempt persistence implemented.
- [ ] Response persistence implemented.
- [ ] Result persistence implemented.
- [ ] Historical snapshot persistence implemented.
- [ ] Deadline-based examination recovery implemented.
- [ ] Transactional finalization implemented.
- [ ] LocalStorage preferences implemented.
- [ ] JSON export implemented.
- [ ] JSON import validation implemented.
- [ ] Replace-all restore implemented.
- [ ] Reset-progress confirmation implemented.
- [ ] Database errors handled.
- [ ] Database tests passing.

---

# 18. Future Extensibility

The database architecture should support future improvements, including:

- Multiple user profiles on the same device.
- Cloud synchronization.
- Cross-device progress restoration.
- Advanced analytics.
- Additional examination formats.
- More sophisticated backup and import strategies.

These features are outside the initial implementation scope.

Any future expansion must preserve the integrity of existing examination records.

---

# 19. Final Design Principles

The database is responsible for protecting the learner's progress and preserving examination history.

The implementation must prioritize:

1. Data integrity over convenience.
2. Reliable persistence over optimistic UI feedback.
3. Deadline-based recovery over timer counters.
4. Historical snapshots over references to mutable question content.
5. Transactional finalization over independent record updates.
6. Explicit backup and restoration over assumptions about browser storage permanence.

The application should be designed so that a learner's progress is preserved as reliably as browser storage permits, while communicating clearly whenever that protection is unavailable.

**End of Database Schema and Data Persistence Specification — Version 1.0**