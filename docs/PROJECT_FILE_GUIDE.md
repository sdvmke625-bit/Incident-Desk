# IncidentDesk file guide

This guide describes every project source, configuration, test, and documentation file that belongs in the repository. Generated output such as `node_modules/`, `frontend/dist/`, coverage files, and Git internals is intentionally excluded.

## Repository map

```text
Incident_Investigator/
├── README.md
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── package.json
├── package-lock.json
├── docs/PROJECT_FILE_GUIDE.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── jest.config.cjs
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── routes.js
│       ├── controllers.js
│       ├── config/db.js
│       ├── middleware/
│       ├── models/
│       ├── modules/
│       ├── scripts/
│       ├── utils/
│       └── *.test.js
└── frontend/
    ├── .env.example
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles.css
        ├── components/
        ├── context/
        └── services/
```

## Root files

| File                         | Purpose                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `root package.json`          | Workspace scripts and dependency policy.                                                       |
| `package-lock.json`          | Exact dependency tree resolved by npm, so installations are repeatable.                        |
| `.gitignore`                 | Excludes installed packages, build output, secrets, coverage data, and OS metadata from Git.   |
| `.prettierignore`            | Excludes generated or dependency files from formatting.                                        |
| `.prettierrc.json`           | Defines the shared JavaScript, JSX, CSS, JSON, and Markdown formatting rules.                  |
| `README.md`                  | Project overview, setup, API routes, lifecycle, checks, security notes, and known limitations. |
| `docs/PROJECT_FILE_GUIDE.md` | This guide to the purpose of each project file and how requests move through the app.          |

## Backend files

| File                                                      | Purpose                                                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `backend/package.json`                                    | API scripts and backend runtime/test dependencies.                                                       |
| `backend/jest.config.cjs`                                 | Jest configuration for the backend's native ES module tests.                                             |
| `backend/.env.example`                                    | Names and safe placeholders for backend environment variables; copy to .env locally.                     |
| `backend/src/app.js`                                      | Creates/configures Express, middleware, route mounting, and shared error handling.                       |
| `backend/src/server.js`                                   | Loads environment configuration, connects MongoDB, and starts the HTTP server.                           |
| `backend/src/config/db.js`                                | MongoDB connection setup using Mongoose.                                                                 |
| `backend/src/routes.js`                                   | Maps HTTP paths and methods to controllers with authentication/authorization/validation middleware.      |
| `backend/src/controllers.js`                              | HTTP request handlers; delegates domain work to module services and shapes responses.                    |
| `backend/src/middleware/auth.js`                          | Reads bearer JWTs, attaches the verified user, and checks allowed roles.                                 |
| `backend/src/middleware/errorHandler.js`                  | Turns application and validation errors into consistent API error responses.                             |
| `backend/src/middleware/validate.js`                      | Parses and validates request payloads, parameters, and queries with schemas.                             |
| `backend/src/models/User.js`                              | User account schema, role and activity fields, and password-hash protections.                            |
| `backend/src/models/Incident.js`                          | Incident record schema, lifecycle status/timestamps, assignment, severity, and embedded root-cause data. |
| `backend/src/models/TimelineEvent.js`                     | Separate appendable incident timeline records, including status changes and notes.                       |
| `backend/src/models/ActionItem.js`                        | Corrective follow-up tasks, ownership, priority, due dates, and completion state.                        |
| `backend/src/models/AuditLog.js`                          | Audit records for actions requiring a persistent history.                                                |
| `backend/src/modules/auth/auth.schemas.js`                | Validation rules for registration and login requests.                                                    |
| `backend/src/modules/auth/auth.service.js`                | Authentication domain logic: account creation, password verification, and token issuance.                |
| `backend/src/modules/incidents/incident.schemas.js`       | Validation schemas for incident creation, updates, transitions, root cause, and list queries.            |
| `backend/src/modules/incidents/stateMachine.js`           | Pure rules for allowed incident status transitions.                                                      |
| `backend/src/modules/incidents/incident.service.js`       | Incident access checks, CRUD, lifecycle orchestration, and transition history writes.                    |
| `backend/src/modules/timeline/timeline.service.js`        | Creates and retrieves incident timeline events.                                                          |
| `backend/src/modules/actionItems/actionItem.service.js`   | Creates, updates, completes, and lists corrective action items with access rules.                        |
| `backend/src/modules/postmortem/postmortem.service.js`    | Builds a deterministic Markdown report from incident, timeline, and action-item data.                    |
| `backend/src/modules/analytics/analytics.service.js`      | Admin analytics aggregation and resolved-duration calculations.                                          |
| `backend/src/modules/analytics/analytics.service.test.js` | Unit tests for resolution-duration analytics, including reopening and legacy records.                    |
| `backend/src/utils/asyncHandler.js`                       | Wraps async Express handlers so rejected promises reach the error middleware.                            |
| `backend/src/utils/errors.js`                             | Shared typed application errors and HTTP status/code helpers.                                            |
| `backend/src/scripts/createAdmin.js`                      | One-time trusted-shell command for provisioning the first admin account.                                 |
| `backend/src/app.integration.test.js`                     | HTTP contract tests for health, validation, authentication, and not-found behavior.                      |
| `backend/src/workflow.integration.test.js`                | Database-backed API workflow tests using an in-memory MongoDB server.                                    |
| `backend/src/modules/incidents/stateMachine.test.js`      | Unit tests for allowed and rejected state-machine transitions.                                           |

## Frontend files

| File                                   | Purpose                                                                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/package.json`                | React/Vite scripts and browser dependencies.                                                                                           |
| `frontend/index.html`                  | Vite HTML entry point and document metadata for the React app.                                                                         |
| `frontend/vite.config.js`              | Vite development/build configuration and React plugin registration.                                                                    |
| `frontend/tailwind.config.js`          | Tailwind CSS content scanning and theme configuration.                                                                                 |
| `frontend/postcss.config.js`           | PostCSS plugin configuration for Tailwind and Autoprefixer.                                                                            |
| `frontend/.env.example`                | Safe example for the frontend API base URL.                                                                                            |
| `frontend/src/main.jsx`                | Browser entry point: imports global styles and mounts React.                                                                           |
| `frontend/src/App.jsx`                 | Routes, shared authenticated shell, and screens for login, incidents, timeline, root cause, actions, postmortem, audit, and analytics. |
| `frontend/src/components/Shared.jsx`   | Reusable UI primitives such as page headings, statuses, severity badges, empty states, and incident rows.                              |
| `frontend/src/context/AuthContext.jsx` | Stores current user/token state and exposes login, registration, and sign-out actions.                                                 |
| `frontend/src/services/api.js`         | Shared Fetch API client for JSON requests and consistent API error handling.                                                           |
| `frontend/src/styles.css`              | Global theme, page/component styling, responsive rules, and focus/readability adjustments.                                             |

## How a request moves through the app

1. React calls the shared Fetch client in `frontend/src/services/api.js`.
2. An Express route in `backend/src/routes.js` applies authentication, role, and validation middleware.
3. A controller in `backend/src/controllers.js` translates HTTP input to a service call.
4. A service under `backend/src/modules/` applies business rules and reads or writes Mongoose models.
5. Express returns the shared success or error response shape; React updates the relevant screen.

## How to read the backend folders

- **Models** define how records are stored.
- **Middleware** handles concerns shared across routes.
- **Modules** hold related feature rules and operations. This keeps incident lifecycle, authentication, timeline, action items, postmortems, and analytics distinct while they run in one application.
- **Controllers and routes** connect HTTP to the feature modules.
- **Tests** describe key rules and user-visible API workflows.

## Environment example files

`.env.example` files contain variable names and safe placeholders only. Copy them to local `.env` files and replace the placeholders there. The `.gitignore` excludes those local secret files; never commit real credentials.
