# IncidentDesk

IncidentDesk is a MERN application for tracking engineering incidents from first report through investigation, resolution, and post-incident follow-up. It keeps the workflow, investigation timeline, root cause notes, action items, audit events, and generated Markdown postmortem together.

## Scope

This take-home implementation is intentionally a modular monolith. It does not include alert routing, on-call scheduling, external chat integrations, real-time updates, or AI-generated root cause analysis.

## Features

- Responder registration and JWT login; passwords are hashed with bcrypt.
- Admin and responder roles. Public registration always creates a responder; an operator provisions the first admin from the command line.
- Incident creation, search, filters, pagination, severity, and incident commander assignment.
- Explicit status transitions with required notes and root-cause checks.
- Incident timeline and append-only application audit events.
- Action items with owner, priority, due date, and completion state.
- Root cause and impact documentation.
- Deterministic Markdown postmortem generated from stored incident, timeline, and action-item data.
- Admin summary analytics, including resolution duration summed over separate resolved periods when an incident is reopened.
- Responsive React interface using React Router and the Fetch API.

## Technologies

- **MongoDB** stores users, incidents, timeline events, action items, and audit logs.
- **Express.js** and **Node.js** provide the REST API and application services.
- **React.js** builds the responsive browser interface, with Vite for development and production builds.
- **Mongoose** defines and queries the MongoDB models; Zod validates incoming API data.
- **Jest**, **Supertest**, and **mongodb-memory-server** cover unit, HTTP, and database-backed workflows.

## Demo walkthrough

See [the guided workflow](docs/DEMO.md) for a short run-through of the incident response flow, from registration through a generated postmortem.

## Architecture

```text
React pages and components
        ↓ Fetch API
Express routes → controllers → services → Mongoose models → MongoDB
```

The five collections are `users`, `incidents`, `timelineevents`, `actionitems`, and `auditlogs`. Root cause fields are embedded in an incident because they are bounded incident data. Timeline, action, and audit records are separate because they grow independently and are queried separately.

## Requirements

- Node.js 20.19 or newer
- npm 10 or newer
- MongoDB 6 or newer, local or hosted

## Setup

From the repository root:

```bash
npm install
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set a MongoDB connection string and a random JWT secret of at least 24 characters. Keep the `.env` file private; it is ignored by Git.

Provision the initial admin from a trusted shell. These values are read only for this command and are not included in public registration:

```bash
ADMIN_NAME="Incident Admin" \
ADMIN_EMAIL="admin@example.com" \
ADMIN_PASSWORD="use-a-unique-password-of-12-or-more-characters" \
npm run create-admin
```

Start the API and frontend in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

Open <http://localhost:5173>. The API listens on <http://localhost:5000>. To use another API URL, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

## Main API routes

All routes are under `/api`. Successful responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": ..., "message": ... } }`.

| Method     | Route                                     | Access                                                           |
| ---------- | ----------------------------------------- | ---------------------------------------------------------------- |
| POST       | `/auth/register`                          | Public; responder only                                           |
| POST       | `/auth/login`                             | Public                                                           |
| GET        | `/auth/me`                                | Authenticated                                                    |
| GET        | `/users`                                  | Admin                                                            |
| GET, POST  | `/incidents`                              | Authenticated; scoped to owned/assigned incidents for responders |
| GET, PATCH | `/incidents/:id`                          | Incident reporter/commander or admin                             |
| POST       | `/incidents/:id/transitions`              | Incident reporter/commander or admin                             |
| PATCH      | `/incidents/:id/root-cause`               | Incident reporter/commander or admin                             |
| GET, POST  | `/incidents/:id/timeline`                 | Incident reporter/commander or admin                             |
| GET, POST  | `/incidents/:id/action-items`             | Incident reporter/commander or admin                             |
| PATCH      | `/action-items/:actionItemId`             | Incident access plus assigned-owner/admin rules                  |
| GET        | `/incidents/:id/postmortem`               | Incident reporter/commander or admin                             |
| GET        | `/analytics/summary`, `/analytics/trends` | Admin                                                            |
| GET        | `/incidents/:id/audit`                    | Admin                                                            |

Incident status cannot be changed through the general incident update route. Use the transition endpoint so status, timeline, audit, and lifecycle timestamps stay aligned.

## Incident lifecycle

```text
OPEN → INVESTIGATING → IDENTIFIED → MITIGATED → RESOLVED → CLOSED
                         ↘ INVESTIGATING (reopen from RESOLVED)
```

The state-machine rules also allow investigation to continue from `MITIGATED`, and to return from `IDENTIFIED` to `INVESTIGATING`. A transition into `IDENTIFIED` requires a root cause summary; mitigation, resolution, and reopening require a note. Closed incidents are terminal.

## Checks

Run the backend unit and HTTP contract checks with:

```bash
npm run test:backend
```

Create a production frontend bundle with:

```bash
npm run build:frontend
```

The current automated suite contains 15 checks across four suites. It covers state-machine rules, analytics duration calculations, HTTP health/validation/authentication behavior, and database-backed registration, role protection, incident lifecycle, timeline, root cause, action-item, postmortem, reopen, close, audit, and analytics workflows. The workflow suite uses `mongodb-memory-server`, so it runs without a separately installed MongoDB service. Run `npm run test:backend` to repeat it.

The frontend production bundle was verified with `npm run build:frontend`. A production dependency audit (`npm audit --omit=dev`) reported zero known vulnerabilities. The full development dependency tree still has moderate audit findings in tooling packages; review `npm audit` before upgrading the test/build toolchain.

Format source and documentation consistently with `npm run format`. Use `npm run format:check` to check formatting without changing files. See [`docs/PROJECT_FILE_GUIDE.md`](docs/PROJECT_FILE_GUIDE.md) for a file-by-file explanation of the repository.

## Security notes

- Password hashes are excluded from normal user queries and responses.
- JWT identity comes from the verified token, not request data.
- Registration cannot choose the admin role.
- Request bodies are checked with Zod; list page size is capped at 100.
- Status changes use a dedicated service and endpoint.
- CORS defaults to the local Vite origin; set `CLIENT_ORIGIN` for a deployed frontend.
- Do not put secrets in source control or screenshots.

## Known limitations

- No automated admin removal or password-reset flow is implemented.
- The app uses localStorage for the bearer token; production deployments should review the threat model and consider secure, same-site cookies. Tokens remain valid until expiration or account deactivation; there is no token revocation list.
- Authentication endpoints do not currently have rate limiting, so a production deployment should add throttling and brute-force protections.
- MongoDB transactions are not used, so a database failure between an incident save and its accompanying timeline/audit writes can leave partial history. Production-grade atomicity would require a transaction-capable MongoDB deployment.
- Role rules are intentionally small and do not implement organization or tenant boundaries.
- Analytics are basic operational summaries, not an observability or alerting system.
- No screenshots or hosted demo are included yet; a written workflow walkthrough is provided in `docs/DEMO.md`.

## Code0 activity record

Code0 (Code-Zero agent in the VS Code extension) was connected to OpenRouter's free model. I used it for read-only code exploration and reviews. I independently checked its file references and claims against the implementation and tests.

1. **Map incident creation.** Code0 traced the React form through the API client, Express route, validation schema, controller, service, and Mongoose model. I checked these references in `frontend/src/App.jsx`, `frontend/src/services/api.js`, `backend/src/routes.js`, `backend/src/controllers.js`, `backend/src/modules/incidents/incident.schemas.js`, `backend/src/modules/incidents/incident.service.js`, and `backend/src/models/Incident.js`. Outcome: confirmed new incidents start in `OPEN` and create timeline and audit records.
2. **Explain incident status changes.** Code0 identified the transition form, endpoint, service and state-machine checks. I verified the allowed transitions and required root-cause/transition notes in `backend/src/modules/incidents/stateMachine.js` and the persistence and history writes in `backend/src/modules/incidents/incident.service.js`. Outcome: documented the lifecycle and guarded transition behavior accurately.
3. **Trace validation errors to the interface.** Code0 described how Zod validation failures become the shared API error response and reach the React alert. I checked `backend/src/middleware/validate.js`, `backend/src/middleware/errorHandler.js`, `frontend/src/services/api.js`, and `frontend/src/components/Shared.jsx`. Outcome: verified the request validation and user-visible error path.
4. **Review authentication and authorization.** Code0 located JWT authentication and role checks. I verified Bearer-token verification, inactive-account rejection, and role enforcement in `backend/src/middleware/auth.js`, then checked the protected route wiring in `backend/src/routes.js`. Outcome: confirmed unauthenticated and unauthorized requests receive structured errors.
5. **Review security and reliability limitations.** Code0 flagged token revocation and authentication rate limiting as areas to consider. I checked `backend/src/middleware/auth.js`, `backend/src/app.js`, and the package/route configuration; these controls are not implemented. Outcome: documented them as production limitations rather than claiming they are covered.

Code0 was used for analysis and review only; it did not modify project files or run the test suite. The tests and build listed above were run independently with the project scripts. The initial attempt before OpenRouter was connected returned no review and is not counted among these activities.
