# AGENTS.md

## Project Development Guidelines

These instructions define the coding standards, architectural principles, and development practices for this project.

The primary goal is to produce clean, readable, maintainable, and well-structured code.

Prioritize clarity, simplicity, and consistency over clever solutions, unnecessary abstractions, or overly compact implementations.

---

## 1. General Principles

- Write clean, readable, and predictable code.
- Prefer straightforward solutions over clever or unnecessarily complex ones.
- Keep functions, components, and modules small and focused.
- Follow the Single Responsibility Principle.
- Avoid unnecessary code duplication.
- Reuse existing components, utilities, hooks, and patterns.
- Do not introduce abstractions without a clear practical benefit.
- Avoid overengineering.
- Do not optimize code prematurely.
- Keep the implementation consistent with the existing project architecture.

Code should be easy to understand and maintain by another developer.

## 2. Code Organization and File Structure

Prefer organizing code into small, logically separated files.

- Avoid large files containing multiple unrelated responsibilities.
- Split components, hooks, utilities, constants, types, and business logic into separate modules when appropriate.
- Keep files focused on a single responsibility.
- Prefer named exports where appropriate.
- Avoid creating generic files such as `helpers.ts`, `utils.ts`, or `constants.ts` containing unrelated functionality when separate modules would provide better organization.
- Group related functionality into feature-specific directories.
- Keep imports organized and consistent.

Example of a preferred structure:

```text
src/
├── components/
│   ├── ui/
│   └── layout/
│
├── features/
│   └── example/
│       ├── components/
│       ├── hooks/
│       ├── utils/
│       ├── constants/
│       ├── types/
│       └── index.ts
│
├── hooks/
├── utils/
├── constants/
├── types/
└── ...
```

This structure is illustrative, not mandatory. Adapt it to the actual project architecture.

Do not create a separate file for every trivial function or constant. Split files when doing so improves readability, reuse, or maintainability.

## 3. React Components

- Keep components small and focused.
- A component should have one clear responsibility.
- Extract independent UI sections into separate components when appropriate.
- Avoid large components containing extensive JSX and unrelated logic.
- Move reusable logic into custom hooks.
- Keep business logic separate from presentation when this improves clarity.
- Avoid deeply nested JSX and conditional rendering.
- Prefer composition over complex components with many conditional branches.
- Avoid unnecessary prop drilling and redundant state.

Do not split components artificially. A component should be extracted when it represents a meaningful UI unit or has an independent responsibility.

## 4. TypeScript

- Use strict TypeScript.
- Never use `any`.
- Avoid type assertions (`as`) unless there is a clear technical justification.
- Avoid non-null assertions (`!`).
- Prefer explicit and meaningful types.
- Use `type` and `interface` consistently with the existing project conventions.
- Prefer discriminated unions for modeling mutually exclusive states.
- Avoid unnecessary type complexity.
- Do not duplicate existing type definitions.
- Keep shared types in dedicated files when appropriate.

Never sacrifice type safety simply to make an implementation shorter.

## 5. Naming Conventions

- Use `camelCase` for variables, functions, and object properties.
- Use `PascalCase` for React components, classes, and types.
- Use `UPPER_SNAKE_CASE` for constants when appropriate.
- Use descriptive names that communicate intent.
- Avoid unclear abbreviations.
- Prefer names that explain what a function or variable represents.

For event handlers:
- Use `handleX` for functions handling events.
- Use `onX` for callback props.

Examples:

```ts
const handleSubmit = () => {};

type UserProfileProps = {
  onSave: () => void;
};
```

## 6. Constants and Utilities

- Extract reusable constants from components and business logic.
- Keep constants in dedicated files.
- Group constants by feature or responsibility.
- Avoid scattering magic numbers and repeated string literals throughout the codebase.
- Keep utility functions small, pure, and focused whenever possible.
- Separate unrelated utility functions into different files.
- Do not create abstractions for one-time operations unless they improve clarity.

## 7. HTML, CSS, and Accessibility

- Use semantic HTML elements.
- Prefer native HTML functionality over unnecessary custom implementations.
- Follow accessibility best practices.
- Use ARIA attributes only when native HTML semantics are insufficient.
- Ensure interactive elements are keyboard accessible.
- Use meaningful labels and alternative text where appropriate.
- Follow the existing styling methodology and naming conventions.
- Avoid unnecessary inline styles.
- Keep styles organized and maintainable.

## 8. State and Business Logic

- Keep state as close as possible to the components that use it.
- Avoid unnecessary global state.
- Separate server state, application state, and local UI state when appropriate.
- Do not duplicate state that can be derived from existing data.
- Keep business logic independent from UI components when practical.
- Avoid unnecessary effects and redundant synchronization.
- Follow the established state management approach already used in the project.

## 9. Dependencies

- Prefer existing dependencies and native platform capabilities.
- Do not install new packages without explicit approval.
- Do not replace existing libraries without explaining the reason.
- Avoid unnecessary dependencies for simple functionality.
- Preserve the existing package manager and dependency versions.
- Do not modify dependency versions unless required by the task and approved.

## 10. Working with Existing Code

Before making changes:

1. Inspect the existing implementation.
2. Identify related components, hooks, utilities, types, and dependencies.
3. Understand the current architecture and conventions.
4. Reuse existing solutions where appropriate.
5. Identify potential side effects of the proposed changes.

During implementation:

- Make the smallest reasonable set of changes.
- Do not refactor unrelated code.
- Preserve existing functionality unless explicitly requested otherwise.
- Do not silently remove features or change established behavior.
- Do not introduce unnecessary architectural changes.
- Keep the implementation consistent with neighboring code.

If a task requires a significant architectural change, explain the proposed approach before implementing it.

## 11. Code Quality and Validation

After implementation:

- Check TypeScript errors.
- Run the relevant linting commands.
- Run relevant tests when available.
- Run the production build when appropriate.
- Fix issues introduced by the changes.
- Do not claim that checks passed if they were not executed.

Do not modify unrelated files simply to eliminate pre-existing warnings or errors.

## 12. Communication and Final Report

After completing a task, provide a concise report containing:

1. What was implemented or changed.
2. Which files were created, modified, or removed.
3. Important architectural or technical decisions.
4. Which validation commands were executed and their results.
5. Any remaining issues or limitations.

If something is unclear or a decision could significantly affect the architecture, ask for clarification instead of making an unjustified assumption.

---

## Final Priority

The quality of the implementation is more important than minimizing the number of lines of code.

Prefer small, focused files, clear component boundaries, explicit types, and straightforward logic.

The resulting code should be easy to read, understand, extend, and maintain.
