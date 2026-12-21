# Question Bank Schema and Content Validation Specification

**Document status:** Initial specification  
**Version:** 1.0  
**Related documents:**
- `docs/requirements.md`
- `docs/architecture.md`

---

# 1. Purpose and Scope

## 1.1 Purpose

This document defines the data structure, metadata, content organization, and validation requirements for the TOEFL ITP Level 1 application's question bank.

Its purpose is to ensure that all questions follow a consistent structure and can be loaded, validated, reused, and maintained reliably.

The specification covers four question categories:

1. Listening Comprehension
2. Structure
3. Written Expression
4. Reading Comprehension

It also defines the structures for shared learning resources, including listening audio recordings and reading passages.

## 1.2 Design Principles

The question bank must follow these principles:

1. **Consistency:** All questions share a common metadata structure.
2. **Separation:** Question content is separate from application logic and UI components.
3. **Reusability:** Questions can be reused in practice sessions and examinations.
4. **Traceability:** Each question has a unique identifier and version.
5. **Reviewability:** Draft, reviewed, and approved content follow a controlled workflow.
6. **Extensibility:** New question types and topics can be introduced without redesigning the entire question bank.
7. **Historical integrity:** Changes to current questions must not modify previous examination records.

## 1.3 Content Format

All question-bank content must use JSON.

The production application must only load approved questions.

---

# 2. Content Directory Structure

The content workflow and production question bank must remain separate.

```text
toefl-itp-simulation/
│
├── content/
│   ├── drafts/
│   │   ├── listening/
│   │   ├── structure/
│   │   ├── written-expression/
│   │   └── reading/
│   │
│   └── reviewed/
│       ├── listening/
│       ├── structure/
│       ├── written-expression/
│       └── reading/
│
└── src/
    └── data/
        ├── questions/
        │   └── approved/
        │       ├── listening/
        │       ├── structure/
        │       ├── written-expression/
        │       └── reading/
        │
        ├── passages/
        │   └── reading-passages.json
        │
        ├── audio/
        │   └── listening-audio.json
        │
        └── test-sets/
            └── test-sets.json
```

### Directory Responsibilities

| Directory | Purpose | Loaded by application? |
|---|---|---|
| `content/drafts/` | AI-generated or manually created drafts | No |
| `content/reviewed/` | Content awaiting final approval | No |
| `src/data/questions/approved/` | Approved production questions | Yes |
| `src/data/passages/` | Shared reading passages | Yes |
| `src/data/audio/` | Listening audio metadata | Yes |
| `src/data/test-sets/` | Examination manifests | Yes |

The application must never load content directly from the draft or reviewed directories.

The folder location is the primary publication control. A question's `status` field provides additional validation and traceability.

---

# 3. Common Question Schema

All question types must share a common set of metadata fields.

## 3.1 Required Fields

| Field | Data type | Description |
|---|---|---|
| `id` | String | Unique question identifier |
| `examSection` | String | Examination section |
| `category` | String | Learning category |
| `topic` | String | Primary learning topic |
| `difficulty` | String | Internal difficulty classification |
| `questionType` | String | Question format |
| `question` | String | Question prompt or instruction |
| `correctAnswer` | String | Correct option or segment identifier |
| `explanation` | String | Explanation of the correct answer |
| `learningPoint` | String | Main educational takeaway |
| `tags` | Array of strings | Search and categorization tags |
| `status` | String | Content approval status |
| `version` | Number | Question version |

## 3.2 Optional Fields

| Field | Data type | Description |
|---|---|---|
| `createdAt` | String | Creation timestamp |
| `updatedAt` | String | Last modification timestamp |
| `author` | String | Content creator or contributor |
| `reviewedBy` | String | Human reviewer |
| `reviewedAt` | String | Review timestamp |
| `reviewNotes` | String | Review comments |
| `sourceNotes` | String | Internal content-development notes |

Timestamps should use ISO 8601 format.

## 3.3 Allowed Values

### Examination Section

```json
[
  "listening",
  "structure",
  "reading"
]
```

### Category

```json
[
  "listening",
  "structure",
  "written-expression",
  "reading"
]
```

`examSection` and `category` are separate fields. Structure and Written Expression questions share the `structure` examination section while retaining distinct categories.

### Difficulty

```json
[
  "beginner",
  "intermediate",
  "advanced"
]
```

These difficulty labels are internal educational classifications, not official ETS difficulty categories.

### Status

```json
[
  "draft",
  "reviewed",
  "approved",
  "rejected"
]
```

Only `approved` questions may be included in production.

### Question Type

The supported formats are:

| Question type | Description |
|---|---|
| `sentence-completion` | Conventional four-option question (A-D) |
| `error-identification` | A sentence represented by an ordered `sentenceParts` array (A-D) |

Listening and Reading use `sentence-completion` for conventional answer options. Structure uses `sentence-completion`, and Written Expression uses `error-identification`.

---

# 4. Question ID Convention

Every question must have a unique ID.

Use the following convention:

| Section | Prefix | Example |
|---|---|---|
| Listening | `LIS` | `LIS-0001` |
| Structure | `STR` | `STR-0001` |
| Written Expression | `WE` | `WE-0001` |
| Reading | `REA` | `REA-0001` |

Rules:

1. IDs must be unique across the entire question bank.
2. IDs must not change when a question is edited.
3. New questions receive new IDs.
4. Deleted or retired IDs must not be reused.
5. Question versions must be tracked separately from IDs.

For example, modifying `STR-0001` should increment its `version` rather than create a new ID, provided it remains the same underlying question.

A substantially different question should receive a new ID.

---

# 5. Section-Specific Schemas

## 5.1 Listening Comprehension

### Purpose

Listening questions assess the learner's ability to understand spoken English.

Content categories may include:

- Short conversations.
- Longer conversations.
- Talks and lectures.

Question objectives may include:

- Main idea.
- Specific details.
- Inference.
- Speaker intention.
- Function.
- Attitude.
- Organization.

### Additional Fields

| Field | Data type | Description |
|---|---|---|
| `audioGroupId` | String | Reference to shared audio metadata |
| `question` | String | Question asked about the recording |
| `options` | Object | Four answer options |
| `correctAnswer` | String | Correct option key |

### Example

```json
{
  "id": "LIS-0001",
  "examSection": "listening",
  "category": "listening",
  "topic": "short-conversations",
  "difficulty": "beginner",
  "questionType": "sentence-completion",
  "audioGroupId": "AUD-0001",
  "question": "What does the woman imply?",
  "options": {
    "A": "She has already completed the assignment.",
    "B": "She needs more time to finish the assignment.",
    "C": "She has forgotten about the assignment.",
    "D": "She does not understand the assignment."
  },
  "correctAnswer": "B",
  "explanation": "The woman's response indicates that she has not finished the assignment and needs additional time.",
  "learningPoint": "Pay attention to indirect expressions and implied meaning in conversations.",
  "tags": [
    "listening",
    "inference",
    "short-conversation"
  ],
  "status": "approved",
  "version": 1
}
```

### Audio Group Structure

Audio recordings must be stored separately from individual questions.

This allows multiple questions to reference the same conversation or lecture.

Example: `listening-audio.json`

```json
[
  {
    "audioGroupId": "AUD-0001",
    "audioType": "short-conversation",
    "audioFile": "assets/audio/listening/aud-0001.mp3",
    "transcript": "Woman: ... Man: ...",
    "questionIds": [
      "LIS-0001",
      "LIS-0002"
    ],
    "version": 1
  }
]
```

Allowed `audioType` values:

- `short-conversation`
- `long-conversation`
- `talk`

### Listening Rules

1. One audio group may be referenced by multiple questions.
2. Every referenced audio group must exist.
3. Every audio group must have a valid audio file.
4. Audio metadata must contain a valid list of associated question IDs.
5. Transcript content must remain accessible in Practice Mode.
6. Transcripts must not be displayed during Examination Mode.
7. Examination Mode must prevent replay and seeking through application logic.
8. Practice Mode may permit replay and transcript access.

The audio recording should be treated as a shared resource rather than duplicated inside every question.

---

## 5.2 Structure

### Purpose

Structure questions assess the learner's understanding of English grammar through sentence completion.

Possible topics include:

- Subject-verb agreement.
- Verb tenses.
- Noun clauses.
- Adjective clauses.
- Adverb clauses.
- Parallel structure.
- Pronouns.
- Prepositions.
- Word forms.
- Comparisons.
- Conditional sentences.

### Additional Fields

| Field | Data type | Description |
|---|---|---|
| `options` | Object | Four answer choices |
| `correctAnswer` | String | Correct option key |

### Example

```json
{
  "id": "STR-0001",
  "examSection": "structure",
  "category": "structure",
  "topic": "subject-verb-agreement",
  "difficulty": "beginner",
  "questionType": "sentence-completion",
  "question": "The students in the classroom _____ preparing for the examination.",
  "options": {
    "A": "is",
    "B": "are",
    "C": "was",
    "D": "be"
  },
  "correctAnswer": "B",
  "explanation": "The subject is 'students', which is plural. Therefore, the plural verb 'are' is required.",
  "learningPoint": "A plural subject requires a plural verb in the present continuous tense.",
  "tags": [
    "grammar",
    "subject-verb-agreement",
    "sentence-completion"
  ],
  "status": "approved",
  "version": 1
}
```

### Structure Rules

1. Each question must have exactly four options.
2. Each option must have a unique key: A, B, C, or D.
3. Exactly one option must be correct.
4. The correct answer must match one of the option keys.
5. The sentence must be grammatically and semantically coherent.
6. Distractors should be plausible and relevant to the learning objective.

---

## 5.3 Written Expression

### Purpose

Written Expression questions assess the learner's ability to identify grammatical errors in written sentences.

Possible topics include:

- Verb forms.
- Subject-verb agreement.
- Nouns.
- Adjectives and adverbs.
- Pronouns.
- Articles.
- Prepositions.
- Word choice.
- Parallel structure.

### Additional Fields

| Field | Data type | Description |
|---|---|---|
| `sentenceParts` | Array | Ordered selectable sentence segments |
| `correctAnswer` | String | ID of the erroneous segment |

### Why Use Sentence Parts?

Unlike Structure questions, Written Expression questions require learners to identify an error within a sentence.

Therefore, the sentence should not be represented as a normal text string with manually inserted underscores.

Instead, divide the sentence into selectable segments represented by the ordered `sentenceParts` array.

This makes it possible to render the sentence with interactive answer areas while preserving the original sentence structure.

### Example

```json
{
  "id": "WE-0001",
  "examSection": "structure",
  "category": "written-expression",
  "topic": "subject-verb-agreement",
  "difficulty": "beginner",
  "questionType": "error-identification",
  "question": "Identify the part of the sentence that contains an error.",
  "sentenceParts": [
    {
      "id": "A",
      "text": "The students"
    },
    {
      "id": "B",
      "text": "in the classroom"
    },
    {
      "id": "C",
      "text": "is preparing"
    },
    {
      "id": "D",
      "text": "for the examination"
    }
  ],
  "correctAnswer": "C",
  "explanation": "The subject 'students' is plural, so the verb should be 'are preparing' rather than 'is preparing'.",
  "learningPoint": "Always identify the actual subject of a sentence before checking subject-verb agreement.",
  "tags": [
    "grammar",
    "subject-verb-agreement",
    "error-identification"
  ],
  "status": "approved",
  "version": 1
}
```

### Written Expression Rules

1. Every question must contain exactly four entries in `sentenceParts`.
2. Entry IDs must be A, B, C, and D in sentence order.
3. Exactly one entry must contain the intended error.
4. The correct answer must reference a valid sentence-part ID.
5. The parts must preserve the original sentence order.
6. The sentence must remain understandable when the parts are combined.
7. The explanation must identify the grammatical issue and provide the correction.

The UI may display the segments with labels or underlining, depending on the final examination design.

---

## 5.4 Reading Comprehension

### Purpose

Reading questions assess the learner's ability to understand academic and informational passages.

Possible topics include:

- Science.
- History.
- Geography.
- Biology.
- Technology.
- Sociology.
- Arts and culture.
- Environmental studies.

Question objectives may include:

- Main idea.
- Specific information.
- Inference.
- Vocabulary in context.
- Reference.
- Author's purpose.
- Organization.
- Factual detail.

### Additional Fields

| Field | Data type | Description |
|---|---|---|
| `passageId` | String | Reference to a shared reading passage |
| `question` | String | Question about the passage |
| `options` | Object | Four answer choices |
| `correctAnswer` | String | Correct option key |

### Example

```json
{
  "id": "REA-0001",
  "examSection": "reading",
  "category": "reading",
  "topic": "main-idea",
  "difficulty": "beginner",
  "questionType": "sentence-completion",
  "passageId": "READ-PASS-001",
  "question": "What is the main subject of the passage?",
  "options": {
    "A": "The development of modern transportation systems.",
    "B": "The history of ancient architecture.",
    "C": "The effects of industrial agriculture.",
    "D": "The importance of international trade."
  },
  "correctAnswer": "A",
  "explanation": "The passage primarily discusses the development of transportation systems and their influence on urban development.",
  "learningPoint": "To identify a main idea, consider the overall focus of the passage rather than a single supporting detail.",
  "tags": [
    "reading",
    "main-idea",
    "passage-comprehension"
  ],
  "status": "approved",
  "version": 1
}
```

### Reading Passage Structure

Reading passages must be stored independently.

Example: `reading-passages.json`

```json
[
  {
    "passageId": "READ-PASS-001",
    "title": "The Development of Urban Transportation",
    "content": "Original reading passage content...",
    "topic": "urban-development",
    "difficulty": "beginner",
    "questionIds": [
      "REA-0001",
      "REA-0002",
      "REA-0003",
      "REA-0004"
    ],
    "wordCount": 250,
    "version": 1
  }
]
```

### Reading Rules

1. A passage may have multiple associated questions.
2. Every referenced passage must exist.
3. Every passage must contain original reading content.
4. Associated question IDs must be valid.
5. Passage content must be displayed consistently across its questions.
6. Questions should assess different aspects of the passage where appropriate.
7. The application should avoid unnecessarily repeating the full passage for every question.

---

# 6. Question Bank Organization

## 6.1 Individual Question Files

Questions should initially be stored as individual JSON files.

Example:

```text
approved/
├── listening/
│   ├── LIS-0001.json
│   └── LIS-0002.json
│
├── structure/
│   ├── STR-0001.json
│   └── STR-0002.json
│
├── written-expression/
│   ├── WE-0001.json
│   └── WE-0002.json
│
└── reading/
    ├── REA-0001.json
    └── REA-0002.json
```

Advantages:

- Easier content review.
- Easier editing.
- Easier identification of individual questions.
- Better compatibility with AI-assisted content generation.
- Smaller changes in version control.

The application may combine these files into an internal collection during the build process or load them through Vite's static asset/import mechanisms.

The implementation must ensure that only approved files are included in the production build.

## 6.2 Question Bank Manifest

A manifest should provide a central index of approved question IDs.

Example: `question-bank.json`

```json
{
  "schemaVersion": 1,
  "lastUpdated": "2026-12-21",
  "sections": {
    "listening": [
      "LIS-0001",
      "LIS-0002"
    ],
    "structure": [
      "STR-0001",
      "STR-0002"
    ],
    "written-expression": [
      "WE-0001",
      "WE-0002"
    ],
    "reading": [
      "REA-0001",
      "REA-0002"
    ]
  }
}
```

The manifest must not become a second source of question content. It only indexes the questions.

The application should verify that each listed question exists and belongs to the correct section.

---

# 7. Test Set Manifest Schema

Standard examination sets must use explicit question IDs.

The test-set manifest ensures that examinations have predictable content and correct question counts.

Example:

```json
{
  "schemaVersion": 1,
  "testSets": [
    {
      "testSetId": "FULL-001",
      "name": "TOEFL ITP Level 1 - Full Test 001",
      "type": "full-test",
      "status": "unavailable",
      "sections": [
        {
          "section": "listening",
          "durationMinutes": 35,
          "requiredQuestionCount": 50,
          "questionIds": []
        },
        {
          "section": "structure",
          "durationMinutes": 25,
          "requiredQuestionCount": 40,
          "questionIds": []
        },
        {
          "section": "reading",
          "durationMinutes": 55,
          "requiredQuestionCount": 50,
          "questionIds": []
        }
      ]
    }
  ]
}
```

This is a structural example, not a usable examination set. The empty question lists mean the test is unavailable.

### Test Set Rules

For a Full Test:

- Listening: exactly 50 questions.
- Structure category: exactly 20 questions.
- Written Expression category: exactly 20 questions.
- Reading: exactly 50 questions.
- Total: exactly 140 questions.
- No duplicate question IDs within the test set.

For a Section Test:

- Listening: exactly 50 questions.
- Structure category: exactly 20 questions.
- Written Expression category: exactly 20 questions.
- Reading: exactly 50 questions.

A section test must use the same standard duration as its corresponding examination section.

The application should determine availability through validation rather than trusting the manifest's `status` field alone.

If a question set is incomplete, the application must prevent the user from starting it as a standard examination.

---

# 8. Question Versioning and Historical Snapshots

## 8.1 Versioning

Each question must have a numeric version.

Example:

```json
{
  "id": "STR-0001",
  "version": 2
}
```

Increment the version whenever the question content is meaningfully changed.

Changes that require a version increment include:

- Question wording.
- Answer options.
- Correct answer.
- Explanation.
- Learning point.
- Other changes that could affect how a learner answers or understands the question.

Minor metadata corrections may also be versioned to preserve traceability.

## 8.2 Historical Snapshots

When an examination or practice attempt begins, the application should preserve the question content used in that attempt.

A snapshot should include:

- Question ID.
- Question version.
- Section.
- Question type.
- Prompt.
- Conventional options or ordered `sentenceParts`.
- Correct answer.
- Explanation.
- Learning point.
- Relevant passage or audio metadata.

The snapshot should contain sufficient information to reconstruct the historical question without relying on the current question bank.

This prevents question revisions from changing the meaning of historical results.

---

# 9. Automated Validation Rules

Question validation must be implemented through:

```bash
npm run validate:questions
```

The validator should inspect approved questions, supporting content, and test-set manifests.

## 9.1 General Validation

| Rule | Expected result |
|---|---|
| Unique IDs | No duplicate IDs |
| Valid examination section | Must match `listening`, `structure`, or `reading` |
| Valid category | Must match `listening`, `structure`, `written-expression`, or `reading` |
| Valid difficulty | Must match allowed difficulty values |
| Valid question type | Must match `sentence-completion` or `error-identification` |
| Required metadata | All mandatory fields present |
| Valid version | Positive integer |
| Valid status | Must be `approved` in production |
| Valid tags | Array of non-empty strings |
| Explanation | Must not be empty |
| Learning point | Must not be empty |

## 9.2 Option-Based Validation

For Listening, Structure, and Reading:

- Exactly four options.
- Option keys must be A, B, C, and D.
- All options must contain non-empty text.
- Correct answer must reference one valid option.
- No duplicate option keys.

## 9.3 Written Expression Validation

- Exactly four entries in `sentenceParts`.
- Entry IDs must be A, B, C, and D.
- Every entry must contain non-empty text.
- Correct answer must reference one valid entry.
- Entry order must be preserved.

The validator cannot automatically guarantee that the selected segment contains exactly one genuine grammatical error. This requires human review.

## 9.4 Listening Validation

- Referenced audio group must exist.
- Audio file path must resolve to an available asset.
- Audio group must reference valid question IDs.
- Question must belong to the correct audio group.

## 9.5 Reading Validation

- Referenced passage must exist.
- Passage content must not be empty.
- Passage question references must be valid.
- Question must belong to the correct passage.

## 9.6 Test Set Validation

- Required question count must match the standard.
- All referenced question IDs must exist.
- Every referenced question must be approved.
- Every question must belong to the appropriate section.
- No duplicate IDs within the test set.
- Every referenced passage and audio resource must exist.

## 9.7 Validation Output

The validator should produce a readable report.

Example:

```text
Question Bank Validation

Listening:
  Total: 15
  Approved: 15
  Errors: 0

Structure:
  Total: 15
  Approved: 15
  Errors: 0

Written Expression:
  Total: 15
  Approved: 14
  Errors: 1

Reading:
  Total: 15
  Approved: 15
  Errors: 0

Test Sets:
  Full Test 001: INCOMPLETE
  Listening: 15 / 50
  Structure: 15 / 20
  Written Expression: 15 / 20
  Reading: 15 / 50

Overall Status: FAILED
```

A validation failure must return a non-zero exit code so that GitHub Actions can stop the deployment.

---

# 10. Human Content Review

Automated validation checks structure, not educational quality.

Every question must receive human review before approval.

## 10.1 Review Checklist

**Language and Accuracy**

- Is the question grammatically correct?
- Is the intended meaning clear?
- Is the question appropriate for TOEFL ITP preparation?
- Is the correct answer genuinely defensible?
- Are the distractors plausible but incorrect?

**Question Quality**

- Does the question test the intended skill?
- Is the difficulty classification reasonable?
- Is the question free from unnecessary ambiguity?
- Does the explanation justify the correct answer?

**Listening**

- Is the recording clear?
- Does the transcript match the recording?
- Is the question answerable from the recording?
- Is the answer supported by the dialogue or talk?

**Structure**

- Is there exactly one defensible correct option?
- Are the distractors grammatically relevant?

**Written Expression**

- Does exactly one segment contain an error?
- Is the error identifiable without relying on ambiguous interpretation?
- Does the explanation provide the correct construction?

**Reading**

- Does the passage support the correct answer?
- Is the question answerable from the passage?
- Are inference questions logically justified?
- Are vocabulary questions supported by context?

## 10.2 Approval Workflow

```text
Draft
  |
  v
Automated Validation
  |
  v
Human Review
  |
  +----> Rejected / Revision Required
  |
  v
Approved
  |
  v
Production Question Bank
```

Only questions that pass automated validation and human review may enter the approved production directory.

---

# 11. AI-Assisted Content Generation Guidelines

AI may assist with question generation, explanations, distractors, and learning points.

However, generated questions must not be automatically approved.

AI-generated content must follow these rules:

1. Use original question content.
2. Avoid reproducing official ETS examination questions.
3. Avoid copying copyrighted passages or transcripts.
4. Provide one defensible correct answer.
5. Ensure distractors are plausible.
6. Include a clear explanation.
7. Include a useful learning point.
8. Follow the appropriate section schema.
9. Assign unique IDs.
10. Remain in the draft directory until human approval.

For Listening, generated scripts should be reviewed before audio production.

For Reading, passages should be original and reviewed for factual accuracy and appropriate language complexity.

---

# 12. Initial Question Bank Target

The first content development milestone is 60 questions.

| Section | Target |
|---|---:|
| Listening | 15 |
| Structure | 15 |
| Written Expression | 15 |
| Reading | 15 |
| **Total** | **60** |

These questions should cover a variety of topics and question objectives rather than concentrating on a single grammar rule or comprehension skill.

The initial question bank is intended for:

- Testing question rendering.
- Testing answer evaluation.
- Testing explanations.
- Testing audio and passage references.
- Testing topic filtering.
- Testing progress tracking.
- Testing practice workflows.

It must not be represented as a complete TOEFL ITP Level 1 examination.

---

# 13. Future Extensibility

The schema should allow future expansion to include:

- More question topics.
- Additional difficulty levels.
- More listening audio groups.
- Longer reading passages.
- Improved question metadata.
- Additional learning objectives.
- More sophisticated content review records.

New question types should be introduced through explicit schema changes and corresponding validator and UI updates.

Avoid adding arbitrary fields to individual questions without documenting their purpose.

---

# 14. Implementation Checklist

Before implementing the question bank system, verify the following:

- [ ] Common question metadata is defined.
- [ ] Listening schema is defined.
- [ ] Structure schema is defined.
- [ ] Written Expression schema is defined.
- [ ] Reading schema is defined.
- [ ] Audio metadata structure is defined.
- [ ] Reading passage structure is defined.
- [ ] Question ID convention is established.
- [ ] Question manifest structure is established.
- [ ] Test-set manifest structure is established.
- [ ] Versioning rules are documented.
- [ ] Historical snapshot requirements are defined.
- [ ] Automated validation rules are documented.
- [ ] Human review workflow is established.
- [ ] Production imports are restricted to approved content.

---

# 15. Final Design Principles

The question bank is a core educational asset of this application.

Its design must prioritize:

1. Accuracy over quantity.
2. Consistency over convenience.
3. Original content over copied examination material.
4. Human approval over automatic publication.
5. Reusability over duplicated question content.
6. Historical integrity over silent content replacement.

The question bank should grow progressively while maintaining reliable quality standards.

**End of Question Bank Schema and Content Validation Specification — Version 1.0**