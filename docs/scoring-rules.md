# Scoring and Performance Analytics Specification

**Document status:** Initial specification  
**Version:** 1.0  
**Related documents:**
- `docs/requirements.md`
- `docs/architecture.md`
- `docs/question-schema.md`
- `docs/database-schema.md`

---

# 1. Purpose and Scope

## 1.1 Purpose

This document defines the scoring methodology, performance calculations, analytics rules, weakness identification, and learning recommendation logic for the TOEFL ITP Level 1 Learning and Simulation Application.

The scoring system must support:

- Immediate feedback in Practice Mode.
- Raw scoring in Section Test and Full Test.
- Section-level performance analysis.
- Topic-level performance analysis.
- Historical performance tracking.
- Identification of learning strengths and weaknesses.
- Personalized practice recommendations.
- Future implementation of verified TOEFL ITP scaled-score estimates.

## 1.2 Core Principles

The scoring system follows these principles:

1. Raw scores are the primary scoring measure.
2. Every question contributes equally to the raw score unless a future documented rule specifies otherwise.
3. Unanswered questions are not classified as incorrect responses in stored response data.
4. Accuracy and attempted accuracy must be distinguished.
5. Practice and examination performance must be analyzed separately.
6. Weakness identification must use sufficient response data.
7. Recommendations must be based on demonstrated performance rather than isolated mistakes.
8. Historical results must remain consistent.
9. Scaled scores must never be invented or presented as official scores.
10. Analytics should help learners improve rather than merely display statistics.

---

# 2. TOEFL ITP Level 1 Examination Structure

The application follows the standard TOEFL ITP Level 1 structure.

| Section | Questions | Time Limit | Official Scaled Score Range |
|---|---:|---:|---:|
| Listening Comprehension | 50 | 35 minutes | 31–68 |
| Structure and Written Expression | 40 | 25 minutes | 31–68 |
| Reading Comprehension | 50 | 55 minutes | 31–67 |
| **Total** | **140** | **115 minutes** | **310–677** |

The Structure and Written Expression section contains two question formats:

- Structure: Sentence Completion.
- Written Expression: Error Identification.

Both contribute to the same section raw score.

These examination specifications describe the standard test structure. The application must not imply that its unofficial practice materials are official ETS examination questions.

---

# 3. Scoring Architecture

## 3.1 Separation of Responsibilities

Scoring, analytics, and recommendations should be separate application responsibilities.

| Component | Responsibility |
|---|---|
| Scoring Engine | Evaluates answers and calculates raw scores |
| Analytics Engine | Analyzes historical performance |
| Recommendation Engine | Suggests suitable learning activities |
| Results Service | Coordinates and persists completed results |

Recommended implementation:

```text
src/
├── engines/
│   ├── ScoringEngine.js
│   ├── AnalyticsEngine.js
│   └── RecommendationEngine.js
└── services/
    └── ResultsService.js
```

## 3.2 Scoring Modes

The application supports three modes:

- Practice
- Section Test
- Full Test

All modes use the same fundamental answer-evaluation logic.

However, their feedback behavior differs.

| Feature | Practice | Section Test | Full Test |
|---|---|---|---|
| Immediate correctness feedback | Yes | No | No |
| Explanations during session | Yes | No | No |
| Raw score | Yes | Yes | Yes |
| Detailed result review | Yes | Yes | Yes |
| Historical analytics | Yes | Yes | Yes |

Practice Mode is designed for learning. Examination Mode is designed to simulate testing conditions.

---

# 4. Answer Evaluation

## 4.1 Multiple-Choice Questions

For standard multiple-choice questions, the application compares the selected answer with the approved answer key.

Example:

```json
{
  "questionId": "STR-0001",
  "selectedAnswer": "B",
  "correctAnswer": "B",
  "isCorrect": true
}
```

If the selected answer differs from the correct answer:

```json
{
  "questionId": "STR-0001",
  "selectedAnswer": "A",
  "correctAnswer": "B",
  "isCorrect": false
}
```

If no answer is selected:

```json
{
  "questionId": "STR-0001",
  "selectedAnswer": null,
  "isCorrect": null
}
```

## 4.2 Answer Evaluation Rules

1. Only approved answer keys may be used.
2. Every question must have one defensible correct answer.
3. An unanswered question must remain distinguishable from an incorrect response.
4. Practice Mode may evaluate a response immediately.
5. Examination Mode must not reveal correctness before submission.
6. Final evaluation must use the question snapshot associated with the attempt.

## 4.3 Written Expression

Written Expression questions must use the same scoring principle as other multiple-choice questions.

The correct option identifies the erroneous segment.

The scoring engine must not independently interpret or generate grammatical corrections.

It must use the approved question answer key.

---

# 5. Raw Scoring

## 5.1 Raw Score Definition

The raw score represents the number of correctly answered questions.

Formula:

**Raw Score = Number of Correct Answers**

Example:

| Question | Response | Evaluation |
|---|---|---|
| 1 | B | Correct |
| 2 | A | Incorrect |
| 3 | C | Correct |
| 4 | Unanswered | Unanswered |
| 5 | D | Correct |

Result:

- Correct: 3
- Incorrect: 1
- Unanswered: 1
- Total: 5
- Raw Score: 3

## 5.2 Section Raw Score

Each examination section receives an independent raw score.

Example:

| Section | Correct | Total | Raw Score |
|---|---:|---:|---:|
| Listening | 35 | 50 | 35 |
| Structure and Written Expression | 28 | 40 | 28 |
| Reading | 32 | 50 | 32 |

## 5.3 Full Test Raw Score

The total raw score is the sum of all correct responses across the three sections.

Example:

35 + 28 + 32 = 95

The learner's Full Test raw score is 95 out of 140.

The application may display the raw score as:

**95 / 140**

It must not label this value as an official TOEFL ITP score.

---

# 6. Accuracy Calculations

The application must distinguish between overall accuracy and attempted accuracy.

## 6.1 Overall Accuracy

Formula:

Accuracy = (Correct Answers / Total Questions) × 100

Example:

- Correct: 35
- Total: 50

Accuracy = (35 / 50) × 100 = 70%

This calculation includes unanswered questions in the denominator.

## 6.2 Attempted Accuracy

Formula:

Attempted Accuracy = (Correct Answers / Answered Questions) × 100

Where:

Answered Questions = Correct + Incorrect

Example:

- Correct: 35
- Incorrect: 5
- Unanswered: 10

Attempted Accuracy = (35 / 40) × 100 = 87.5%

This metric measures accuracy among questions the learner attempted.

If no questions were answered, attempted accuracy must be null.

## 6.3 Display Rules

The results page should display:

- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Raw score.
- Overall accuracy.
- Attempted accuracy.

Accuracy should be displayed as a percentage with one decimal place where appropriate.

Raw scores must remain integers.

Calculations must use full precision internally. Rounding should occur only when displaying values.

---

# 7. Section-Level Performance

The application must calculate performance separately for:

1. Listening Comprehension.
2. Structure and Written Expression.
3. Reading Comprehension.

For each section, calculate:

- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Total questions.
- Raw score.
- Overall accuracy.
- Attempted accuracy.
- Average response time, where reliable timing data is available.

Example:

| Section | Raw Score | Accuracy |
|---|---:|---:|
| Listening | 35/50 | 70% |
| Structure and Written Expression | 28/40 | 70% |
| Reading | 32/50 | 64% |

Section performance should be displayed through simple visualizations such as:

- Horizontal progress bars.
- Section comparison charts.
- Accuracy cards.
- Historical trend charts.

Visualizations must always be accompanied by understandable numerical values.

---

# 8. Topic-Level Performance

## 8.1 Purpose

Topic-level analysis helps learners understand which English skills require additional practice.

Example topics:

**Listening**
- Main Idea
- Factual Information
- Inference
- Speaker's Purpose
- Speaker's Attitude
- Organization

**Structure**
- Subject-Verb Agreement
- Verb Tenses
- Clauses
- Parallelism
- Pronouns
- Prepositions

**Written Expression**
- Verb Forms
- Nouns
- Adjectives and Adverbs
- Pronouns
- Articles
- Word Choice

**Reading**
- Main Idea
- Factual Information
- Inference
- Vocabulary
- Reference
- Author's Purpose
- Organization

The application must use the topic identifiers defined in the approved question bank.

## 8.2 Topic Accuracy

Formula:

Topic Accuracy = (Correct Answers in Topic / Answered Questions in Topic) × 100

Example:

| Topic | Correct | Total | Accuracy |
|---|---:|---:|---:|
| Subject-Verb Agreement | 8 | 10 | 80% |
| Verb Tenses | 5 | 10 | 50% |
| Parallelism | 9 | 10 | 90% |

## 8.3 Minimum Data Threshold

Do not classify a topic as a strength or weakness based on insufficient data.

Initial minimum threshold:

**At least 5 answered questions for a topic.**

Questions that remain unanswered must not count as answered questions for weakness classification.

However, unanswered questions should still contribute to overall accuracy and completion analysis.

## 8.4 Insufficient Data

When fewer than five questions have been answered in a topic, display:

"Not enough practice data yet."

The application may recommend additional practice without labeling the topic as weak.

---

# 9. Performance Classification

The application uses internal educational performance bands.

These bands are project-defined indicators, not official ETS proficiency classifications.

## 9.1 Accuracy Bands

| Accuracy | Classification | Recommendation |
|---|---|---|
| Below 50% | Needs Foundation | Review fundamental concepts |
| 50–69% | Developing | Focused practice |
| 70–84% | Good Progress | Intermediate practice |
| 85–94% | Strong | Advanced practice |
| 95–100% | Excellent | Maintain proficiency |

## 9.2 Classification Rules

1. Use attempted accuracy for topic strength and weakness classification.
2. Require at least five answered questions.
3. Prefer repeated evidence across multiple sessions.
4. Do not classify a topic from one isolated incorrect answer.
5. Display the number of questions supporting a classification.
6. Avoid treating small differences in percentages as definitive differences in ability.

Example:

"Verb Tenses: Developing — 6 correct out of 10 answered questions."

This is more informative than simply displaying "Weak."

## 9.3 Historical Evidence

For personalized weakness identification, prioritize:

- Results from multiple sessions.
- Repeated mistakes in the same topic.
- Recent performance.
- The amount of available evidence.

A single practice session can provide provisional feedback, but repeated patterns should determine longer-term recommendations.

---

# 10. Performance Analytics

## 10.1 Overall Progress

The My Progress page should calculate:

- Total completed attempts.
- Total questions answered.
- Total correct answers.
- Overall accuracy.
- Total learning time.
- Practice session count.
- Examination session count.
- Recent accuracy trend.

Practice and examination results must remain distinguishable.

## 10.2 Historical Trends

The application should support performance analysis over time.

Suggested time filters:

- Last 7 days.
- Last 30 days.
- Last 90 days.
- All time.

Possible visualizations:

- Accuracy over time.
- Raw score over time.
- Section performance comparison.
- Topic-level performance.

Only completed attempts should contribute to completed-session performance trends.

In-progress attempts must not be counted as completed examinations.

## 10.3 Practice Versus Examination Performance

The application must distinguish between learning performance and examination performance.

Practice Mode may show higher accuracy because learners receive immediate feedback and explanations.

Examination Mode should be analyzed separately because it simulates more realistic test conditions.

Do not combine both into one unlabeled accuracy figure.

Keep Practice Mode, Section Test, and Full Test analytics distinguishable. Where session counts or trends are combined, preserve mode metadata and provide separate views or explicit labels.

## 10.4 Recent Versus Previous Performance

The application may compare recent performance with previous performance.

For example:

- Recent five completed attempts.
- Previous five completed attempts.

The comparison should use comparable session types and, where possible, comparable question distributions.

Do not claim improvement or decline when the compared groups are too small or materially different.

---

# 11. Recommendation Engine

## 11.1 Purpose

The Recommendation Engine suggests what the learner should study next.

Recommendations should be based on actual performance records and approved question availability.

## 11.2 Recommendation Inputs

The engine may use:

- Topic accuracy.
- Section accuracy.
- Number of answered questions.
- Repeated incorrect responses.
- Recent performance.
- Previous practice history.
- Available approved questions.
- Learning difficulty.

## 11.3 Recommendation Priorities

Suggested priority order:

1. Repeatedly weak topics with sufficient evidence.
2. Sections with consistently lower performance.
3. Topics that have not received enough practice.
4. Topics that are improving but still need reinforcement.
5. Advanced practice for consistently strong topics.

## 11.4 Recommendation Examples

**Example 1: Weak Topic**

"Review Subject-Verb Agreement."

Reason: The learner has answered 10 questions in this topic with 40% accuracy across multiple sessions.

Suggested action: Start focused topic-based practice.

**Example 2: Insufficient Practice**

"Practice Listening Inference Questions."

Reason: The learner has completed only two questions in this topic.

Suggested action: Complete a short practice session to establish a performance baseline.

**Example 3: Strong Performance**

"Try Advanced Reading Vocabulary Questions."

Reason: The learner has maintained high accuracy across multiple practice sessions.

Suggested action: Continue with more challenging questions.

## 11.5 Recommendation Availability

Recommendations must only offer activities supported by the current approved question bank.

If insufficient approved questions are available, display an appropriate message rather than offering an unavailable practice session.

## 11.6 Recommendation Transparency

Each recommendation should explain why it was generated.

Avoid vague recommendations such as:

"Keep improving your English."

Prefer specific guidance:

"Your accuracy in Verb Tenses is currently 50% across 10 answered questions. Review the topic before attempting a mixed grammar practice session."

---

# 12. Practice Session Analytics

After completing a practice session, display:

- Total questions.
- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Raw score.
- Overall accuracy.
- Attempted accuracy.
- Time spent.
- Question-by-question feedback.
- Correct answers and explanations.
- Learning points.
- Suggested next activity.

Practice feedback should be educational and encouraging.

Avoid presenting incorrect answers as personal failure.

---

# 13. Examination Results Analytics

After completing a Section Test or Full Test, display:

## 13.1 General Summary

- Test type.
- Completion date.
- Duration.
- Total questions.
- Raw score.
- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Overall accuracy.

## 13.2 Section Breakdown

For Full Test:

- Listening raw score and accuracy.
- Structure and Written Expression raw score and accuracy.
- Reading raw score and accuracy.

## 13.3 Question Review

Allow learners to review:

- Their selected answers.
- Correct answers.
- Explanations.
- Learning points.
- Unanswered questions.

For Listening questions, transcript access is permitted during post-test review.

## 13.4 Unofficial Score Notice

Results must clearly communicate that the application provides unofficial educational assessments.

Example:

"Your result is based on the number of correctly answered questions. This is not an official TOEFL ITP score."

---

# 14. TOEFL ITP Scaled Score Policy

## 14.1 Initial Implementation

The initial release must not generate estimated scaled scores.

The application will display raw scores and accuracy only.

## 14.2 Future Implementation

Scaled-score estimates may be introduced only when an appropriate and verified conversion methodology is available.

Requirements:

1. Obtain an authoritative and applicable conversion table or methodology.
2. Confirm its relevance to the examination form and scoring context.
3. Document the source and applicable limitations.
4. Implement conversion separately from raw scoring.
5. Test conversion boundaries and intermediate values.
6. Clearly label results as estimates.
7. Never imply that an estimated result is an official ETS score.

## 14.3 Total Scaled Score Formula

For TOEFL ITP Level 1, the total scaled score is calculated from the three scaled section scores:

Total Score = (Listening + Structure and Written Expression + Reading) / 3 × 10

This formula must only be applied after the individual section scaled scores have been obtained through a verified conversion methodology.

Raw scores must never be inserted directly into this formula.

## 14.4 Separation of Scoring Layers

The architecture must keep:

- Raw answer evaluation.
- Raw score calculation.
- Section score conversion.
- Total scaled score calculation.

as separate responsibilities.

This allows the application to improve its scoring methodology without changing historical raw performance records.

---

# 15. Data Storage Requirements

The scoring and analytics system must integrate with the database specification.

Completed results should be persisted in the `results` object store.

Individual responses should be stored in `responses`.

Historical question content should be retrieved from `questionSnapshots`.

Analytics should be calculated from historical records rather than relying exclusively on temporary UI state.

The application may cache calculated analytics for performance in the future, but historical records remain the source of truth.

---

# 16. Edge Cases

The scoring engine must handle the following conditions:

| Condition | Expected behavior |
|---|---|
| All questions correct | Accuracy = 100% |
| All questions incorrect | Accuracy = 0% |
| All questions unanswered | Accuracy = 0%; attempted accuracy = null |
| Some questions unanswered | Include them in overall accuracy denominator |
| No questions in a topic | Do not generate topic classification |
| Fewer than five answered topic questions | Insufficient evidence |
| Incomplete examination | Do not present it as a completed Full Test |
| Missing answer key | Reject invalid question content |
| Duplicate question in a test set | Reject invalid test-set configuration |
| Missing historical snapshot | Report data integrity issue; do not silently substitute revised content |

The system must not silently ignore malformed records or invalid scoring inputs.

---

# 17. Testing Requirements

Use Vitest to validate scoring and analytics behavior.

## 17.1 Scoring Tests

- Correct answer evaluation.
- Incorrect answer evaluation.
- Unanswered response handling.
- Raw score calculation.
- Section raw score calculation.
- Full Test raw score calculation.
- Overall accuracy.
- Attempted accuracy.
- Division-by-zero handling.

## 17.2 Analytics Tests

- Section performance aggregation.
- Topic performance aggregation.
- Minimum sample threshold.
- Performance classification.
- Practice versus examination separation.
- Historical trend calculations.
- Recent versus previous comparison.

## 17.3 Recommendation Tests

- Weak topic recommendations.
- Insufficient-data recommendations.
- Strong-topic recommendations.
- Repeated weakness detection.
- Recommendation availability checks.
- Empty question-bank handling.

## 17.4 Regression Tests

Whenever scoring logic changes, verify that:

- Existing historical raw results remain unchanged.
- Question snapshots remain intact.
- Practice and examination scoring remain consistent.
- Backup and restore preserve result data.

---

# 18. Implementation Checklist

- [ ] Answer evaluation logic implemented.
- [ ] Raw score calculation implemented.
- [ ] Overall accuracy calculation implemented.
- [ ] Attempted accuracy calculation implemented.
- [ ] Section performance aggregation implemented.
- [ ] Topic performance aggregation implemented.
- [ ] Minimum evidence threshold implemented.
- [ ] Performance classification implemented.
- [ ] Historical trend calculations implemented.
- [ ] Practice and examination analytics separated.
- [ ] Weakness detection implemented.
- [ ] Recommendation Engine implemented.
- [ ] Recommendation explanations implemented.
- [ ] Results persistence integrated.
- [ ] Unofficial score notices implemented.
- [ ] Scaled-score conversion excluded from initial release.
- [ ] Unit tests passing.

---

# 19. Final Design Principles

The scoring and analytics system should help learners understand their progress and identify meaningful opportunities for improvement.

It must prioritize:

1. Accurate raw scoring.
2. Transparent performance calculations.
3. Meaningful section and topic analysis.
4. Evidence-based weakness identification.
5. Actionable learning recommendations.
6. Clear separation between practice and examination performance.
7. Honest communication about unofficial results.

The system must never sacrifice scoring integrity for attractive dashboards or impressive-looking score estimates.

**End of Scoring and Performance Analytics Specification — Version 1.0**