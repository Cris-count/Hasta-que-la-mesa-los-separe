# Repository Guidelines

## Project Structure

This wedding seating simulator uses a Java backtracking engine and an Angular interface. Put seating rules and search logic in `backend/motor`. Put HTTP endpoints in `backend/api`, the Spring Boot module. Consult `docs/WEDDING_RESTRICTIONS.md` when changing how the engine assigns guests to tables.

In `src/app/`, keep screens in `features/`, reusable UI in `shared/`, and wedding fixtures in `data/`. Branding assets live in `public/branding/`, and global styles live in `src/styles.scss`.

## Build and Local Development

Run commands from the repository root. On Windows, `.\scripts\iniciar.ps1` starts the API and Angular together. Pass `-Compilar` to rebuild the backend after editing Java.

- `npm ci` installs frontend dependencies from the lockfile.
- `npm start` serves Angular on port 4200 and proxies `/api` to port 8080.
- `npm run build` writes the production frontend to `dist/hasta-que-la-mesa/`.
- `mvn -f backend/pom.xml install` builds and tests both Java modules.

Use the npm scripts for Angular commands. Their wrapper handles Sass compilation on long Windows paths.

## Coding Style and Naming

Follow `.editorconfig` for two-space indentation and final newlines. Prettier uses single quotes, a 100-column print width, and the Angular parser for HTML templates. Match nearby filenames, such as `guest-stories.data.ts` for a fixture or `MotorTest.java` for a Java test class.

## Testing

Place Angular Vitest cases beside the code they exercise as `*.spec.ts`. Run them once with `npm test -- --watch=false`. Put JUnit tests under the owning module’s `src/test/java/` package and run `mvn -f backend/pom.xml test`. For a seating-rule change, include a small guest arrangement that demonstrates the expected outcome.

## Commits and Pull Requests

Git history is unavailable in this checkout. Use a short imperative commit subject describing the behavior changed. In a pull request, explain the change and list the checks you ran. Link a related issue when applicable and include a screenshot for visible simulator changes.

## API Tooling

<!-- postman-cli:installation:start -->
Postman CLI is installed on this device, and can be used for API Engineering work.
<!-- postman-cli:installation:end -->
