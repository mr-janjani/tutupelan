# TOEFL ITP Learning & Simulation

An independent educational web application designed to help learners improve their English proficiency and prepare for the TOEFL ITP Level 1 examination through structured practice and realistic test simulations.

> **Learning is better when we can help someone we care about grow.**

This project started with a personal motivation: creating a learning tool to help my sister study English. I hope it can eventually become useful to others who want to support their loved ones in learning English, whether by using the application themselves or adapting the project to build something meaningful for someone they care about.

---

## Why Tutupelan?

The name **Tutupelan** has a little story behind it.

It is a playful take on the word *TOEFL*, which is commonly pronounced as "toefel" in Indonesia. In Sundanese, the letter **F** is sometimes pronounced as **P**, making the pronunciation closer to "toepel."

There's another bit of inspiration from Sundanese wordplay: repeating the first syllable of a word to create playful expressions, such as *momobilan* (playing with toy cars), *momotoran* (playing with toy motorcycles), or *mamasakan* (playing at cooking).

Combining these ideas gave us **Tutupelan** — a name that sounds familiar, feels playful, and carries a little piece of Sundanese identity.

Although the name is playful, the purpose behind the project is genuine: making English learning and TOEFL ITP preparation more accessible, starting with someone close to me and hopefully reaching many more learners along the way.

---

## Project Overview

TOEFL ITP Learning & Simulation aims to combine two important learning experiences:

- **Practice and improvement:** Learn through topic-based exercises, immediate feedback, explanations, and performance recommendations.
- **Examination simulation:** Experience structured TOEFL ITP Level 1 practice tests with section-specific timing, question navigation, and examination rules.

The application is designed primarily for students and independent English learners.

It prioritizes learning and continuous improvement rather than simply producing a test score.

**Project status:** The responsive application shell, dashboard, and Phase 2 navigation UI are in place. All six learner destinations are accessible; unfinished features are clearly marked. Learning and examination functionality is not implemented yet.

## Planned Features

### 1. Full Test Simulation

A structured examination experience following the TOEFL ITP Level 1 format.

- Full Test and Section Test.
- Examination instructions before starting.
- Section-specific countdown timers.
- Question navigation and flagging.
- Automatic submission when time expires.
- Interrupted-examination recovery.
- Results and answer review after completion.

### 2. Practice Center

Flexible practice sessions designed to help learners improve specific skills.

Four planned practice modes:

- **Topic-Based Practice:** Focus on a particular topic or skill.
- **Random Practice:** Practice with randomly selected questions.
- **Weakness-Based Practice:** Focus on topics that need improvement.
- **Custom Practice:** Configure practice sessions based on personal preferences.

Practice features will include immediate feedback, correct answers, explanations, learning points, and session summaries.

Listening practice will also support audio replay and transcript access.

### 3. Learning Progress

Track learning development over time through:

- Overall accuracy.
- Section-level performance.
- Topic strengths and weaknesses.
- Learning activity and history.
- Performance trends.
- Recommended practice priorities.

### 4. Test History

Review previous examination attempts, including:

- Test date and duration.
- Overall and section-level results.
- Answer history.
- Correct answers and explanations.

### 5. Personal Settings

Customize the learning experience through:

- Light, dark, and system appearance.
- Examination preferences.
- Learning preferences.
- Local data management.
- Data export and import.

---

## TOEFL ITP Level 1 Examination Structure

The application follows the standard TOEFL ITP Level 1 section structure.

| Section | Questions | Time |
|---|---:|---:|
| Listening Comprehension | 50 | 35 minutes |
| Structure and Written Expression | 40 | 25 minutes |
| Reading Comprehension | 50 | 55 minutes |
| **Total** | **140** | **115 minutes** |

The project will initially prioritize raw performance calculations. Scaled-score estimates will only be introduced if an appropriate and verified conversion reference becomes available.

All results produced by this application are unofficial educational assessments.

---

## Technology Stack

The initial implementation is planned around a lightweight frontend architecture.

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| Vanilla JavaScript ES Modules | Application logic |
| Vite | Development server and production build |
| JSON | Question bank and configuration |
| IndexedDB | Local application data storage |
| `idb` | IndexedDB helper library |
| LocalStorage | Lightweight user preferences |
| Vitest | Unit and integration testing |
| ESLint | Code quality |
| Prettier | Code formatting |
| Git and GitHub | Version control |
| GitHub Actions | Automated checks and deployment |
| GitHub Pages | Static application hosting |

The initial version will not require a backend or user account. Learner data will be stored locally in the browser.

This means data will not automatically synchronize across different devices or browsers.

---

## Getting Started

The application foundation is now set up for local development. Product features will be implemented in later project phases.

### Prerequisites

Install:

- [Node.js](https://nodejs.org/) — use a version supported by the `engines` field in `package.json`.
- [npm](https://www.npmjs.com/) — included with Node.js.
- [Git](https://git-scm.com/).
- [Visual Studio Code](https://code.visualstudio.com/).

GitHub Copilot is recommended as a development assistant, but it is not required to run the application.

### 1. Clone the repository

```bash
git clone https://github.com/mr-janjani/tutupelan.git
cd tutupelan
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Start the development server

```bash
npm run dev
```

Vite will provide a local development URL, typically:

```text
http://localhost:5173/
```

The static examination interface preview is available from the development-only link in the sidebar. The application also blocks its route in production and returns to the Dashboard.

### 4. Build for production

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

### 5. Run tests

```bash
npm run test
```

### 6. Run code quality checks

```bash
npm run lint
npm run format:check
```

To format the application source and configuration files:

```bash
npm run format
```

For the development process and repository conventions, see `docs/development-workflow.md`.

---

## Question Bank and Content Development

Question content is developed progressively using AI-assisted generation followed by mandatory human review.

The content lifecycle is:

```text
AI-assisted generation
        |
        v
     Drafts
        |
        v
Automated validation
        |
        v
    Human review
        |
        v
  Final approval
        |
        v
Production question bank
```

Only approved questions will be included in the production application.

The initial prototype target is 60 questions:

| Section | Initial target |
|---|---:|
| Listening Comprehension | 15 |
| Structure | 15 |
| Written Expression | 15 |
| Reading Comprehension | 15 |
| **Total** | **60** |

The 60 prototype questions are distributed equally across four learning categories: 15 Listening, 15 Structure, 15 Written Expression, and 15 Reading. This collection is intended for practice and development testing, not a complete TOEFL ITP Level 1 examination.

The application uses separate `examSection` and `category` fields. Structure and Written Expression belong to the `structure` examination section but remain separate learning categories.

Full Test availability requires 140 approved questions: 50 Listening, 40 Structure/Written Expression, and 50 Reading. Section Test availability requires the complete standard count for the selected section.

All questions and learning materials should be original and must not reproduce copyrighted examination content without permission.

---

## Project Documentation

The project maintains detailed specifications to guide development and future contributions.

| Document | Description |
|---|---|
| `docs/requirements.md` | Master project requirements and product scope |
| `docs/architecture.md` | Application architecture and technical design |
| `docs/question-schema.md` | Question bank structure and content validation |
| `docs/database-schema.md` | Database entities and data persistence |
| `docs/scoring-rules.md` | Scoring calculations and performance analytics |
| `docs/development-workflow.md` | Development workflow and Git guidelines |
| `docs/testing-strategy.md` | Testing and quality assurance |
| `.github/copilot-instructions.md` | Persistent GitHub Copilot project instructions |

These documents serve as the primary references for implementation decisions.

---

## Development Roadmap

Development will proceed incrementally.

| Phase | Scope | Status |
|---|---|---|
| 1 | Project Foundation | Planned |
| 2 | Dashboard and Navigation | Planned |
| 3 | Question Bank and Data Foundation | Planned |
| 4 | Practice Center | Planned |
| 5 | Full Test Simulation | Planned |
| 6 | Scoring and Results | Planned |
| 7 | Analytics and Settings | Planned |
| 8 | Quality Assurance and Deployment | Planned |

The project will be developed and tested progressively before being considered ready for public use.

---

## Disclaimer

This is an independent educational project developed for English language learning and TOEFL ITP preparation. It is not affiliated with, endorsed by, or sponsored by Educational Testing Service (ETS).

TOEFL and TOEFL ITP are trademarks of ETS. All trademarks belong to their respective owners.

This application provides unofficial practice questions and estimated performance assessments. Its questions, scoring estimates, and learning materials do not represent official ETS examination content or official TOEFL ITP scores.

---

## License

The project uses separate licenses for different kinds of work:

- **Source code:** MIT License. See the [LICENSE] file.
- **Original educational content:** CC BY 4.0.
- **Audio recordings and illustrations:** Individually licensed with attribution and licensing metadata.
- **Third-party materials:** Retain their respective licenses.

Do not apply the MIT License or CC BY 4.0 to content for which this project does not hold the rights.

---

## A Final Note

This project began with a simple intention: helping someone I love learn English.

I hope it can grow into something that allows other people to do the same.

Learning a language takes time, patience, and consistent practice. This application aims to make that journey a little more structured, accessible, and encouraging.

**Built with a purpose to learn, improve, and help others grow.**