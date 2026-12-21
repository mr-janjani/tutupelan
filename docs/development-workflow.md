# Development Workflow and Git Guidelines

**Filename:** `docs/development-workflow.md`  
**Document title:** Development Workflow and Git Guidelines  
**Version:** 1.0  
**Status:** Project Specification  
**Related documents:**
- `docs/requirements.md` — Master Project Requirements
- `docs/architecture.md` — Architecture Specification
- `docs/question-schema.md` — Question Bank Schema and Content Validation Specification
- `docs/database-schema.md` — Database Schema and Data Persistence Specification
- `docs/scoring-rules.md` — Scoring and Performance Analytics Specification

---

## 1. Purpose

This document defines the development workflow, Git practices, coding conventions, content management process, and deployment approach for the TOEFL ITP Learning and Simulation application.

Its purpose is to ensure that development remains:

- Consistent with the approved project requirements and architecture.
- Manageable through small, understandable implementation steps.
- Easy to maintain and extend.
- Verifiable through testing and human review.
- Safe to deploy without introducing unfinished features or unapproved content.

The project will use an iterative development approach. Each implementation phase must meet its acceptance criteria before the project moves to the next phase.

## 2. Development Principles

The following principles guide all development activities.

### 2.1 Follow the approved specifications

The documents in the `docs/` directory are the primary references for implementation decisions.

If a proposed implementation conflicts with an approved specification, the discrepancy must be identified and discussed before changing the implementation or specification.

### 2.2 Develop progressively

Implement one manageable feature or group of related features at a time.

Avoid generating the entire application in one large implementation step. Each change should be small enough to understand, review, test, and modify.

### 2.3 Keep the architecture simple

The MVP should use Vanilla JavaScript with ES Modules and a modular structure.

Do not introduce frameworks, services, or dependencies without a clear technical reason.

### 2.4 Separate application logic from content

Question content, examination rules, application logic, and user interface components must remain separate.

For example:
- Question data belongs in the question bank.
- Scoring calculations belong in the scoring engine.
- Database operations belong in database services and repositories.
- UI components should display information and handle user interaction without containing hardcoded question banks or business rules.

### 2.5 Verify before considering work complete

Generated code is not automatically correct.

Every implementation must be reviewed and verified through appropriate checks before being considered complete.

---

## 3. Technology Stack

The following technologies are approved for the initial development.

| Area | Technology | Purpose |
|---|---|---|
| Structure | HTML5 | Application markup |
| Styling | CSS3 | Visual design and responsive layout |
| Application logic | Vanilla JavaScript ES Modules | Application functionality |
| Development server and build | Vite | Local development and production builds |
| Package management | npm | Dependency management |
| Content format | JSON | Question bank and configuration data |
| Primary storage | IndexedDB | Attempts, responses, results, and user data |
| IndexedDB helper | idb | Simplified IndexedDB operations |
| Preferences | LocalStorage | Lightweight user preferences |
| Charts | Chart.js (optional) | Progress visualization |
| Unit testing | Vitest | Business logic and utility testing |
| Code quality | ESLint | JavaScript linting |
| Formatting | Prettier | Consistent code formatting |
| Version control | Git and GitHub | Source control and collaboration |
| CI/CD | GitHub Actions | Automated checks and deployment |
| Hosting | GitHub Pages | Static application hosting |

### 3.1 Runtime requirements

Use a currently supported Node.js LTS release compatible with the selected Vite version.

The project should document its required Node.js version so that development environments remain consistent.

Use npm and commit `package-lock.json` to ensure reproducible dependency installation.

### 3.2 Dependency policy

Only introduce a dependency when it provides a clear benefit that justifies its maintenance cost.

Before adding a new package:
1. Identify the problem it solves.
2. Check whether the existing stack can solve the problem adequately.
3. Review its maintenance status and compatibility.
4. Explain why it is necessary.
5. Obtain approval before changing the dependency list.

Do not add a frontend framework to the initial MVP without an explicit architecture decision.

---

## 4. Repository Structure

The repository should follow the approved structure defined in `docs/architecture.md`.

The following is the expected high-level organization:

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
│
├── content/
│   ├── drafts/
│   └── reviewed/
│
├── public/
│   └── assets/
│
├── src/
│   ├── main.js
│   ├── App.js
│   ├── styles/
│   ├── components/
│   ├── pages/
│   ├── engines/
│   ├── services/
│   ├── database/
│   ├── data/
│   ├── router/
│   └── utils/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
│
└── scripts/
    └── validate-questions.js
```

This structure is a baseline, not a requirement to create every file immediately.

Create directories and files when they become necessary for the current implementation phase. Avoid empty placeholder modules and unnecessary abstractions.

---

## 5. Local Development Workflow

### 5.1 Initial project setup

The project should be initialized using Vite.

Example setup commands:

```bash
npm create vite@latest . -- --template vanilla
npm install
npm install idb
npm install -D vitest eslint prettier
```

Additional packages, such as Chart.js, should be introduced only when their corresponding features are implemented.

After initialization, configure:
- Vite.
- ESLint.
- Prettier.
- Vitest.
- `.gitignore`.
- `package.json` scripts.
- The initial application folder structure.

### 5.2 Development commands

The following npm scripts should be available as the project develops:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Generate the production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Check JavaScript code quality |
| `npm run format` | Format project files |
| `npm run format:check` | Check formatting consistency |
| `npm run test` | Run the test suite |
| `npm run validate:questions` | Validate question bank content |

Scripts should be added progressively as the corresponding tools and validation processes are configured.

### 5.3 Daily development cycle

The recommended development cycle is:

1. Identify the feature or task.
2. Review the relevant project specifications.
3. Define the expected behavior and acceptance criteria.
4. Implement the smallest useful change.
5. Review the generated or modified code.
6. Run relevant checks and tests.
7. Verify the feature manually where necessary.
8. Commit the completed change.
9. Update documentation if the implementation changes an approved decision.

This cycle should be repeated for each feature.

---

## 6. Git and Version Control Guidelines

Git will be used to track development history and maintain stable application versions.

### 6.1 Main branch

The `main` branch represents the stable version of the application.

It should contain code that has passed the required checks and is suitable for deployment.

Avoid developing large or experimental features directly on `main`.

### 6.2 Feature branches

For larger changes, use a separate feature branch.

Suggested naming conventions:

| Branch type | Naming example |
|---|---|
| Feature | `feature/practice-center` |
| Bug fix | `fix/timer-resume` |
| Documentation | `docs/update-scoring-rules` |
| Refactoring | `refactor/question-service` |

For small changes, working directly on `main` may be acceptable during the early solo-development stage, provided the change is verified before committing.

### 6.3 Commit conventions

Use short, descriptive commit messages with the following prefixes:

| Prefix | Purpose | Example |
|---|---|---|
| `feat:` | New functionality | `feat: add practice question navigation` |
| `fix:` | Bug fixes | `fix: preserve timer after page refresh` |
| `docs:` | Documentation changes | `docs: update database schema` |
| `test:` | Test additions or modifications | `test: add scoring engine tests` |
| `refactor:` | Code restructuring | `refactor: separate question loading logic` |
| `style:` | Formatting and visual styling | `style: improve dashboard spacing` |
| `chore:` | Maintenance and configuration | `chore: configure eslint` |

Commit messages should describe what changed, not simply say "update" or "changes".

### 6.4 Commit frequency

Commit after completing a coherent, verified unit of work.

Avoid:
- One enormous commit containing many unrelated changes.
- Committing unfinished experimental code to the stable branch.
- Committing generated files or temporary files unnecessarily.
- Including unrelated changes in the same commit.

### 6.5 Repository hygiene

The `.gitignore` file should exclude items such as:

```text
node_modules/
dist/
.env
.env.*
!.env.example
.DS_Store
Thumbs.db
```

Do not commit:
- Credentials or private tokens.
- Local environment secrets.
- Temporary build artifacts.
- Unnecessary editor or operating-system files.
- Private learner data or exported examination histories.

Because this is a static frontend application, never place secrets in client-side code or configuration. Anything included in the production bundle may be inspected by users.

---

## 7. GitHub Copilot Development Workflow

GitHub Copilot will be used as a development assistant, not as an autonomous decision-maker.

The developer remains responsible for architecture, code correctness, content quality, and final approval.

### 7.1 Before requesting implementation

For each task:

1. Identify the relevant document in `docs/`.
2. Explain the feature and its intended behavior.
3. Identify affected modules and files.
4. State any constraints or existing functionality that must be preserved.
5. Define how the result will be verified.

Avoid vague requests such as "build the whole examination system".

Prefer a specific task such as:

> Implement the question navigator for the examination interface. It must display answered, unanswered, and flagged states. Follow the examination behavior defined in `docs/requirements.md` and preserve the existing examination state model.

### 7.2 During implementation

Copilot should be instructed to:

- Follow the approved project architecture.
- Reuse existing services and components where appropriate.
- Keep modules focused on their responsibilities.
- Avoid duplicating existing logic.
- Avoid hardcoding question content into UI components.
- Use only approved question content in production.
- Preserve existing functionality.
- Write or update tests for business logic.
- Explain significant architectural changes before implementing them.

### 7.3 After implementation

Review the changes before accepting them.

Check:
- Whether the implementation follows the specifications.
- Whether the affected files are appropriate.
- Whether existing functionality still works.
- Whether tests and validation pass.
- Whether the user interface behaves correctly.
- Whether new dependencies or architectural changes were introduced.

Do not accept code solely because Copilot reports that implementation is complete.

### 7.4 Architecture changes

If Copilot suggests a different architecture or a new dependency, stop and evaluate the suggestion before implementation.

An architectural change must be discussed, approved, and reflected in the relevant documentation.

---

## 8. Question Bank Content Workflow

Question content must follow the review and approval process defined in `docs/question-schema.md`.

### 8.1 Content lifecycle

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

### 8.2 Content management rules

- AI-assisted generation is permitted.
- Human review is mandatory.
- Only approved questions may enter the production question bank.
- Draft and reviewed content must remain outside `src/` and `public/`.
- Question IDs must remain unique.
- Changes to approved questions must be versioned appropriately.
- Question content must follow the approved schema.
- Every question must have a defensible correct answer and an explanation.

### 8.3 Automated validation

Run:

```bash
npm run validate:questions
```

The validation process should check:
- JSON syntax and schema compliance.
- Unique question IDs.
- Valid section, topic, and difficulty values.
- Required question fields.
- Valid answer references.
- Exactly four options where required.
- Required explanations and learning points.
- Valid passage and audio references.
- Valid `examSection` and `category` fields.
- Valid question formats and `sentenceParts` where applicable.
- Required category distribution for prototype and test sets.
- Approved status and production-folder eligibility.
- Duplicate questions within a test-set manifest.

Automated validation does not replace human review of educational accuracy, ambiguity, or language quality.

### 8.4 Test-set readiness

The application must distinguish between prototype content and a complete examination question set.

The initial target of 60 questions is for prototype development and testing. It must not be presented as a complete TOEFL ITP Level 1 examination.

A Full Test option must remain unavailable until the complete required question set is available and approved.

---

## 9. Implementation Phases

Development will proceed through the following phases.

| Phase | Name | Main deliverables |
|---|---|---|
| 1 | Project Foundation | Vite setup, folder structure, design tokens, responsive foundation |
| 2 | Dashboard and Navigation | Main layout, navigation, dashboard, empty states |
| 3 | Question Bank and Data Foundation | Question loading, validation, IndexedDB, sample content |
| 4 | Practice Center | Practice modes, feedback, explanations, audio, summaries |
| 5 | Full Test Simulation | Test selection, instructions, timer, navigation, submission, recovery |
| 6 | Scoring and Results | Raw scoring, answer review, results, history |
| 7 | Analytics and Settings | Progress dashboard, recommendations, settings, export/import |
| 8 | QA and Deployment | Quality checks, accessibility, CI/CD, GitHub Pages deployment |

### 9.1 Phase progression

Each phase should have:

- A defined scope.
- A list of expected deliverables.
- Relevant acceptance criteria.
- Appropriate automated checks.
- Manual verification where necessary.

A phase should not be considered complete simply because its UI has been generated.

Do not move to the next phase while critical defects or unresolved architectural issues remain in the current phase.

The detailed test requirements and acceptance approach are defined in `docs/testing-strategy.md`.

---

## 10. GitHub Actions and Continuous Integration

GitHub Actions will automate essential checks whenever changes are pushed or submitted for integration into `main`.

The workflow should eventually include:

1. Install dependencies using the lockfile.
2. Run ESLint.
3. Validate the production question bank.
4. Run Vitest.
5. Generate the production build.
6. Deploy to GitHub Pages only after the required checks pass.

The deployment workflow should be maintained in:

```text
.github/workflows/deploy.yml
```

### 10.1 Deployment conditions

A deployment must not proceed if:
- Dependencies cannot be installed.
- Linting fails.
- Question validation fails.
- Required tests fail.
- The production build fails.

The exact test coverage and CI configuration will be defined in `docs/testing-strategy.md`.

---

## 11. GitHub Pages Deployment

The MVP will be deployed as a static application using GitHub Pages.

### 11.1 Vite base path

GitHub Pages project sites are commonly hosted under a repository-specific path.

The Vite configuration must account for this when generating production asset paths.

Example:

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS
    ? '/toefl-itp-simulation/'
    : '/',
});
```

Replace `toefl-itp-simulation` with the actual GitHub repository name if it differs.

### 11.2 Routing

Use hash-based routing for the initial application so that page navigation works reliably on GitHub Pages without requiring server-side route rewriting.

### 11.3 Deployment verification

After deployment, verify:

- The application loads correctly.
- Navigation works on the deployed site.
- CSS, JavaScript, images, and audio assets load correctly.
- IndexedDB operations work over HTTPS.
- Practice sessions can be completed.
- Examination timers and recovery work as expected.
- Export and import function correctly.
- Desktop and mobile layouts remain usable.

### 11.4 Hosting limitations

GitHub Pages provides static hosting, not a backend service.

The MVP will therefore not provide:
- User accounts and authentication.
- Cloud-synchronized progress.
- Server-side question delivery.
- Server-side protection of answer keys.

Because question data and answer keys are included in client-accessible application files, they cannot be guaranteed secret from users who inspect the application.

This limitation is acceptable for the initial educational MVP. A future backend can be considered if secure assessment delivery, user accounts, or cloud synchronization becomes necessary.

---

## 12. Release and Changelog Management

Maintain `CHANGELOG.md` to record meaningful project updates.

Suggested format:

```markdown
# Changelog

## [Unreleased]

### Added
- 

### Changed
- 

### Fixed
- 

## [0.1.0] - YYYY-MM-DD

### Added
- Initial application foundation.
```

Use semantic versioning as a general guide:

- **Major:** Significant changes that introduce incompatible behavior.
- **Minor:** New features or capabilities.
- **Patch:** Bug fixes and small improvements.

For the early MVP, version numbers can begin with `0.x.x`.

Before a release:
1. Review completed changes.
2. Run the required checks.
3. Verify the production build.
4. Update the changelog.
5. Commit the release changes.
6. Deploy the approved version.
7. Verify the deployed application.

---

## 13. Definition of Done

A feature or implementation task is considered complete when the applicable conditions below are satisfied.

- [ ] The implementation follows the approved specifications.
- [ ] The code is organized in the appropriate modules.
- [ ] Existing functionality has not been unintentionally removed or broken.
- [ ] Relevant tests have been added or updated.
- [ ] Linting and formatting checks pass.
- [ ] The production build succeeds.
- [ ] Manual verification has been performed where necessary.
- [ ] No unapproved dependencies or architectural changes have been introduced.
- [ ] Relevant documentation has been updated.
- [ ] Changes have been committed with a descriptive message.

Not every task requires every type of test, but the developer must identify which checks are appropriate.

---

## 13.1 Persistence, Migration, Backup, and Licensing

- Database migrations must be versioned and preserve existing learner data.
- Migrations must be tested against previous database versions.
- Backup format versions must remain independent from IndexedDB database versions.
- Backups must include attempts, responses, results, question snapshots, learning analytics, preferences/settings, backup version, and export timestamp.
- Imports must validate completely, merge by unique IDs, detect conflicts, and preserve existing data on failure.
- Application source code uses MIT; original educational content uses CC BY 4.0.
- Audio and illustrations retain individual licenses and attribution metadata.

---

## 14. Future Considerations

The following capabilities are outside the initial MVP scope and should not be introduced prematurely:

- Backend services and APIs.
- User registration and authentication.
- Cloud synchronization.
- Multi-user administration.
- Remote question bank management.
- Secure server-side answer-key handling.
- Advanced automated end-to-end testing.
- Native mobile applications.

The architecture should remain sufficiently modular to accommodate future expansion without requiring unnecessary complexity in the initial version.

---

## 15. Final Development Policy

The project should prioritize correctness, maintainability, and educational value over implementation speed.

GitHub Copilot can accelerate development, but the developer must understand and approve the resulting code.

The application should be built incrementally, with each phase reviewed and verified before proceeding.

All implementation decisions must remain consistent with the approved project specifications unless a change is explicitly discussed and documented.

**End of Document**