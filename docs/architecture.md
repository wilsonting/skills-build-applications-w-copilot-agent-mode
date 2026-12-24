# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Implemented decisions:
- Presentation tier decision: Use the shared API client and a small shared data-loading hook; each route owns its response rendering and accessible loading, empty, and error states.
- Logic tier decision: Keep request validation and business behavior in explicit service functions; return deliberate 4xx errors for invalid input and missing users.
- Data tier decision: Add required Mongoose fields and validation while preserving the current idempotent, non-destructive seed behavior.
- Activity tracking approach: Require existing user/team references and valid activity fields; compute points from submitted minutes and set the occurrence time on creation.
- Team management approach: Require a name, preserve the submitted mascot and members, and reject malformed or missing member references.
- Leaderboard approach: Sum activity points per team, include teams without activity at zero points, and assign 1-based ranks after descending sort.
- Workout suggestions approach: Find the user by email, prefer workouts matching the user's goal then recent activity focus, and include a reason with each suggestion.

## Test plan

Commands, failure meanings, and latest results:

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — model validation or seed/idempotency contract failure. **Passed: 5/5.**
- API command: `npm run test:api --prefix octofit-tracker/backend` — endpoint validation, persistence, aggregation, or recommendation contract failure. **Passed: 4/4.**
- Frontend command: `npm test --prefix octofit-tracker/frontend` — route rendering or accessible loading/empty/error state failure. **Passed: 15/15.**
- Backend build command: `npm run build --prefix octofit-tracker/backend` — backend TypeScript type-check failure. **Passed.**
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — frontend type-check or production bundling failure. **Passed.**
