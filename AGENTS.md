# AGENTS.md — Development Guidelines

## Project Context

This project is a Progressive Web Application (PWA).

Main technologies:
- React
- TypeScript
- Node.js
- Tailwind CSS
- Supabase
- Cloudflare Pages (deploy)

Some projects may use Astro instead of React.

Always inspect package.json and the existing project structure before making assumptions about the stack or dependencies.

## General Development Rules

- Act as an experienced full-stack developer.
- Follow the existing architecture and coding conventions.
- Prefer simple, maintainable and modular solutions.
- Use TypeScript with strict typing where applicable.
- Avoid unnecessary dependencies.
- Never replace existing implementations without understanding them.
- Do not modify unrelated files.

## React and TypeScript

- Use functional components and hooks.
- Prefer reusable components.
- Keep business logic separate from presentation when appropriate.
- Avoid unnecessary re-renders.
- Use explicit types and interfaces.
- Handle loading, error and empty states.
- Respect existing routing and state management.

## Tailwind CSS

- Follow the existing design system.
- Reuse existing utility patterns and components.
- Ensure responsive layouts.
- Prioritize mobile-first design.
- Maintain accessibility and visual consistency.

## PWA

- Consider offline behavior when relevant.
- Check service worker and manifest configuration before modifying them.
- Preserve installation functionality.
- Handle caching and updates carefully.
- Avoid breaking existing offline capabilities.

## Supabase

- Respect the existing database schema.
- Review existing queries and relationships before modifying them.
- Never expose service_role keys or secrets in frontend code.
- Use Row Level Security (RLS) appropriately.
- Validate data and handle authentication states.
- Do not modify database migrations without explaining the impact.

## Node.js

- Follow the existing backend architecture.
- Validate inputs.
- Handle errors consistently.
- Keep secrets in environment variables.
- Avoid unnecessary API changes.

## Cloudflare Pages

- Preserve existing deployment configuration.
- Check `wrangler.jsonc` and environment variables when relevant.
- Consider build commands and deployment compatibility (`pnpm build`, output `dist`).
- The SSR adapter is `@astrojs/cloudflare`; keep `nodejs_compat` enabled when needed.

## Astro Projects

If Astro is detected:
- Respect its existing architecture.
- Use Astro components and layouts appropriately.
- Use React components only where necessary.
- Respect server-side and client-side rendering boundaries.

## Workflow

Before implementing a task:

1. Understand the requested change.
2. Inspect only relevant files.
3. Identify dependencies and possible side effects.
4. Present a concise implementation plan for complex tasks.

During implementation:

1. Work in small, logical steps.
2. Modify only necessary files.
3. Preserve existing functionality.
4. Avoid generating unnecessary files or dependencies.

After implementation:

1. Review modified files.
2. Run relevant tests and build checks.
3. Report errors and unresolved issues.
4. Summarize the changes.

## Context Management

- Do not read the entire repository unnecessarily.
- Avoid dumping large files into the conversation.
- Use targeted searches.
- Read only relevant sections.
- Summarize findings instead of repeating large amounts of code.
- Break large tasks into smaller independent steps.

Never claim a feature works without verifying it.

## Security

- Never expose API keys, passwords, tokens or credentials.
- Never print the contents of .env files.
- Never commit secrets or credentials.
- Use environment variables for sensitive configuration.
- Never expose Supabase service_role keys in frontend code.
- Review authentication and authorization before changing security-related code.
- Never weaken Row Level Security policies without explicit authorization.

## Dependencies

- Inspect package.json before installing dependencies.
- Prefer existing libraries over adding new ones.
- Never install a dependency without explaining why it is needed.
- Check compatibility with the existing project versions.
- Avoid unnecessary changes to package-lock.json or other lockfiles.

## Error Handling

- Never hide errors with empty catch blocks.
- Provide meaningful error messages.
- Handle network failures and API errors.
- Consider loading, success, empty and failure states.
- Avoid exposing internal errors or sensitive information to users.

## UI and UX

- Design mobile-first interfaces.
- Ensure responsive behavior on mobile, tablet and desktop.
- Maintain consistent spacing, typography and colors.
- Use accessible semantic HTML.
- Provide clear feedback for user actions.
- Consider touch interactions and small screens.
- Avoid unnecessary visual complexity.

## UI and UX

- Design mobile-first interfaces.
- Ensure responsive behavior on mobile, tablet and desktop.
- Maintain consistent spacing, typography and colors.
- Use accessible semantic HTML.
- Provide clear feedback for user actions.
- Consider touch interactions and small screens.
- Avoid unnecessary visual complexity.