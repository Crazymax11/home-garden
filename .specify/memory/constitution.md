<!--
Sync Impact Report
Version change: 1.0.0 -> 1.1.0
Modified principles:
- I. Personal Value First (unchanged)
- II. React + TypeScript Baseline (unchanged)
- III. Simplest APK Path (unchanged)
- IV. Manual Verification Is Mandatory (unchanged)
- V. Small, Understandable Increments (unchanged)
- Added VI. Russian User Interface
Added sections:
- None
Removed sections:
- None
Templates requiring updates:
- Updated: .specify/templates/plan-template.md
- Updated: .specify/templates/spec-template.md
- Updated: .specify/templates/tasks-template.md
- Checked: .specify/templates/commands/*.md (directory absent)
- Checked: runtime guidance docs (no project README/docs/quickstart present)
Follow-up TODOs:
- None
-->
# Home Garden Constitution

## Core Principles

### I. Personal Value First
Every feature MUST solve a concrete personal home/garden need before optimizing for
generality, polish, or reuse. Specs MUST describe the real user workflow in plain
language and identify the smallest useful outcome. This keeps the project focused
as a personal pet project instead of growing into a generic product.

### II. React + TypeScript Baseline
Application code MUST use React with TypeScript. New UI code MUST prefer typed
components, explicit domain types, and simple state management before adding
frameworks or global stores. Plain browser-capable React is the default target so
the app remains easy to run, debug, and wrap.

### III. Simplest APK Path
The Android APK MUST be produced by the simplest reliable wrapper around the
React app. Capacitor Android is the default unless a feature explicitly requires a
different approach. Native Android code, plugins, and permissions MUST be added
only when a feature cannot work through the web layer alone.

### IV. Manual Verification Is Mandatory
Every completed feature MUST include a documented manual verification path and be
checked by hand in the most relevant runtime: browser for web behavior and APK on
an Android device or emulator for packaged behavior. Work is not complete until
the observed result is recorded. Automated checks are useful but do not replace
manual verification for this project.

### V. Small, Understandable Increments
Changes MUST be implemented in small slices that can be understood, run, and
manually verified independently. New dependencies, abstractions, persistence
layers, or build tooling MUST be justified in the plan by the immediate feature
need. Prefer boring, local, maintainable code over speculative architecture.

### VI. Russian User Interface
All user-facing interface text MUST be in Russian by default, including screen
titles, navigation, form labels, validation messages, empty states, action
buttons, recommendations, and verification copy shown inside the app. Technical
artifacts and code identifiers MAY remain in English, but any text visible to
the app user MUST be reviewed during manual verification. This keeps the personal
app usable for its intended Russian-speaking user.

## Technical Constraints

The default stack is React + TypeScript with Vite or an equivalently simple
frontend toolchain. The default APK strategy is to wrap the built web app with
Capacitor Android and produce a debug or release APK by the shortest documented
path.

Features MUST avoid backend services, cloud dependencies, accounts, or remote
storage unless the spec explains why the personal workflow needs them now. Local
storage and local-first behavior are preferred for the initial product shape.

Android permissions, native plugins, background work, and device APIs MUST be
declared in the plan before implementation. If any are introduced, the manual
verification instructions MUST cover the permission prompt and the APK behavior.

## Development Workflow

Each feature spec MUST define independently testable user scenarios and
acceptance criteria. Each implementation plan MUST pass the constitution check
before coding by naming the React + TypeScript approach, APK packaging approach,
manual verification path, and user-facing language expectations.

Tasks MUST include the concrete files or commands needed to run the app, build
the APK, and verify the result by hand. Feature plans MUST define useful
checkpoints where browser and APK behavior can be inspected before additional
scope is added.

## Governance

This constitution supersedes conflicting project practices and Spec Kit outputs.
Plans, specs, and task lists MUST document any intentional deviation from these
principles in their constitution or complexity sections before implementation.

Amendments require updating this file, adding a Sync Impact Report, and checking
dependent templates for drift. Versioning follows semantic versioning: MAJOR for
principle removals or incompatible governance changes, MINOR for new principles
or materially expanded requirements, and PATCH for clarifications that do not
change obligations.

Compliance is reviewed during `/speckit-plan`, `/speckit-tasks`, and before work
is considered done. Manual verification evidence is required for completion even
when automated tests pass.

**Version**: 1.1.0 | **Ratified**: 2026-06-06 | **Last Amended**: 2026-06-06
