# TraceBack – Digital Investigation Platform

A MERN (MongoDB, Express, React, Node) workspace for running technical incident investigations: record symptoms, attach evidence, test hypotheses, confirm a root cause, document the resolution and keep a full audit trail.

## Problem statement

Engineering and IT teams investigating crashes, API failures, database errors or slowdowns usually scatter logs, screenshots, observations and theories across chat, tickets and notes. That makes it hard to see what was tried, what the evidence says, and why a root cause was chosen. TraceBack puts everything for one incident in one structured, traceable place.

## Key features

- **Auth:** register / login with bcrypt-hashed passwords and JWT; `Admin` and `Member` roles (the first account created becomes Admin); protected API and frontend routes.
- **Investigations:** create, list (search, status/priority filters, sorting, pagination), view, edit, delete.
- **Evidence:** Log, Screenshot URL, Observation, API Response, Error Message (text + URL only, no uploads).
- **Hypotheses:** Proposed / Under Investigation / Confirmed / Rejected; link evidence; **only one** can be the confirmed root cause.
- **Lifecycle:** `Draft → Investigating → Root Cause Identified → Resolved → Closed`, enforced by the backend with clear error messages.
- **Resolution:** corrective action, description, verification steps and outcome.
- **Audit timeline:** every change is logged by the backend (never by the frontend).
- **Dashboard & analytics:** Recharts charts built from MongoDB aggregations.

## Technology stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Recharts |
| Backend | Node.js, Express, Mongoose 8, express-validator, Helmet, CORS, Morgan |
| Database | MongoDB (local or Atlas) |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` |
| Tests | Jest + Supertest |

> `bcryptjs` is the pure-JavaScript bcrypt implementation (same algorithm and API as `bcrypt`, no native compilation needed).
> Mongoose is pinned to v8 because Mongoose 9's driver fails its handshake inside Jest.

## Architecture

```
┌──────────────────────┐   HTTPS/JSON    ┌───────────────────────────┐   Mongoose   ┌──────────┐
│ React (Vite) client  │ ─────────────▶ │ Express REST API          │ ───────────▶ │ MongoDB  │
│ pages / components   │  Bearer JWT     │ routes → validators →     │              │          │
│ AuthContext, Axios   │ ◀───────────── │ controllers → services →  │ ◀─────────── │          │
└──────────────────────┘                 │ models; error middleware  │              └──────────┘
                                         └───────────────────────────┘
```

Request flow: `route` → `protect` (JWT) → `express-validator` rules → `validate` → `controller` → `service` helpers (permissions, lifecycle rules, activity log) → Mongoose model → consistent JSON response. Any thrown error is turned into `{ success:false, message, details? }` by the central error handler.

## Folder structure

```
TraceBack/
├── client/src/
│   ├── components/        Sidebar, Navbar, StatCard, Badge, Modal, FormInput, DataTable,
│   │   └── investigation/ EmptyState, LoadingSpinner, ConfirmDialog, TimelineItem, ...
│   │                      (EvidenceSection, HypothesisSection, ResolutionSection)
│   ├── pages/             Login, Register, Dashboard, InvestigationList/Form/Detail, Analytics, Settings
│   ├── layouts/           AppLayout, AuthLayout
│   ├── context/           AuthContext, ToastContext
│   ├── hooks/             useFetch
│   ├── services/          api.js (Axios + JWT interceptor), authService, investigationService
│   └── utils/             constants, format helpers
└── server/
    ├── config/            env.js, db.js
    ├── models/            User, Investigation, Evidence, Hypothesis, Activity, Resolution
    ├── controllers/       auth, investigation, evidence, hypothesis, resolution, dashboard
    ├── routes/            one router per resource
    ├── middleware/        auth (JWT + roles), validate, validators, errorHandler
    ├── services/          activity, access (permissions), lifecycle (workflow rules)
    ├── utils/             constants (enums), ApiError, asyncHandler
    └── tests/             Jest + Supertest
```

## Database schema

| Collection | Main fields | Notes |
|---|---|---|
| `users` | name, email (unique), passwordHash, role | `passwordHash` is `select:false` and never sent to the client |
| `investigations` | title, description, category, severity, priority, status, environment, affectedService, symptoms, expectedBehaviour, actualBehaviour, createdBy→User, assignedTo→User, confirmedRootCause→Hypothesis | Indexes: `{status,priority}`, `category`, `createdBy`, `createdAt`, `title`. Virtual `caseId` (e.g. `TB-3F9A12`) |
| `evidence` | investigationId, title, type, description, screenshotUrl, addedBy | Indexed by `investigationId` |
| `hypotheses` | investigationId, title, explanation, linkedEvidence[]→Evidence, status, createdBy | Linked evidence must belong to the same investigation |
| `activities` | investigationId, action, description, performedBy, relatedEntityId | Index `{investigationId, createdAt}`; written only by backend code |
| `resolutions` | investigationId (unique), rootCause, correctiveAction, resolutionDescription, verificationSteps, verificationOutcome, resolvedBy, resolvedAt | One per investigation |

## Business rules (good interview talking points)

- New investigations are always `Draft` (the client cannot choose the status).
- `Draft → Investigating` is free. `→ Root Cause Identified` needs a **confirmed hypothesis** (422 otherwise). `→ Resolved` needs a **resolution record**. `→ Closed` needs **verification steps + outcome**, and the outcome must not be `Failed`. Skipping steps returns 409.
- Only one hypothesis can be `Confirmed`. Withdrawing it while at *Root Cause Identified* automatically steps the case back to *Investigating*. The root cause is locked once *Resolved*.
- `Closed` investigations are read-only.
- Permissions: anyone logged in can view all investigations and add evidence/hypotheses. Updating an investigation or recording a resolution needs creator / assignee / Admin. Deleting an investigation needs creator / Admin. Editing evidence or a hypothesis needs its author, the investigation's creator/assignee, or Admin.
- Dashboard "Open" = Draft + Investigating + Root Cause Identified; "Resolved" = Resolved + Closed.

## API documentation

All responses: `{ success: true, data, pagination? }` or `{ success: false, message, details? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | `{name,email,password}` → `{user,token}` (409 if email exists) |
| POST | `/api/auth/login` | `{email,password}` → `{user,token}` (401 on failure) |
| GET | `/api/auth/me` | Current user |
| GET | `/api/users` | Users for the "assign investigator" dropdown |
| GET | `/api/investigations` | Query: `page, limit, search, status, priority, category, sort=field:asc|desc` |
| POST | `/api/investigations` | Create (status forced to Draft) |
| GET / PUT / DELETE | `/api/investigations/:id` | Read / update (incl. `status` transitions) / delete with cascade |
| GET / POST | `/api/investigations/:id/evidence` | List / add |
| PUT / DELETE | `/api/evidence/:id` | Edit / delete |
| GET / POST | `/api/investigations/:id/hypotheses` | List / add (`linkedEvidence: [ids]`) |
| PUT / DELETE | `/api/hypotheses/:id` | Edit, link evidence, change status / delete |
| GET | `/api/investigations/:id/timeline` | Activity log, newest first |
| GET / POST | `/api/investigations/:id/resolution` | Read (`data:null` if none) / create-or-update |
| GET | `/api/dashboard/stats` | Counts, distributions, recent activity |
| GET | `/api/analytics` | By status / priority / category + 12-month trend |

Status codes used: 200, 201, 400 (validation / bad id), 401, 403, 404, 409 (conflict / invalid transition), 422 (workflow precondition missing).

## Installation

Prerequisites: **Node.js 18+** and **MongoDB** (local install, or a free MongoDB Atlas cluster).

```bash
# 1) Backend
cd server
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev                 # http://localhost:5000

# 2) Frontend (new terminal)
cd client
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables

`server/.env`

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/traceback` or Atlas URI | Database |
| `JWT_SECRET` | long random string | Signs tokens – **never commit** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |
| `MONGODB_URI_TEST` | `mongodb://127.0.0.1:27017/traceback_test` | Separate DB used by tests |

`client/.env`: `VITE_API_URL=http://localhost:5000/api`

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Testing

MongoDB must be running. Tests use a separate database (`traceback_test`) which they drop.

```bash
cd server && npm test
```

The suite covers: registration (hashing, first-user Admin, duplicate email, weak password), login and invalid login, protected routes, investigation CRUD, permissions, search/filter/sort/pagination, cascade delete, evidence CRUD, hypothesis creation + evidence linking + single root cause, the full lifecycle with every blocked transition, resolution and verification, timeline, dashboard, analytics, and invalid ids / inputs.

Frontend production build: `cd client && npm run build`.

**Manual check – persistence after restart:** create data, stop the server (Ctrl+C), start it again, log in – everything is still there because it lives in MongoDB.

## Screenshots

Add your own after running the app, e.g. `docs/login.png`, `docs/dashboard.png`, `docs/investigation-detail.png`, and reference them here:

```md
![Dashboard](docs/dashboard.png)
```

## Known limitations

- No file uploads (screenshots are URLs only), as specified for the MVP.
- Lifecycle only moves forward; there is no "reopen" of a Closed case.
- Roles are basic (Admin / Member); there is no user-management screen.
- No refresh tokens; the JWT lives in `localStorage` for simplicity (an httpOnly cookie is safer for production).
- Priority sorting is alphabetical, not by severity rank.
- React Flow relationship graph (optional in the brief) is not included.
- No real-time updates; pages refresh after each action.

## Future improvements

Google sign-in, httpOnly cookie auth with refresh tokens, file/screenshot uploads to object storage, a relationship graph of evidence ↔ hypotheses (React Flow), email notifications, comments on evidence, export to PDF, React component tests, CI pipeline.

## AI Development Experience – Code0

Code0 was used throughout development to assist with
architecture analysis, API review, code quality assessment,
security review and testing preparation.

The tool helped identify potential improvements while
allowing me to independently inspect and understand
the existing implementation.

For detailed documentation:

[View Code0 Development Activity Report](./CODE0_DEVELOPMENT_REPORT.md)