# CloudOps — Incident Management System

CloudOps is a full-stack MERN application for reporting, prioritizing, assigning and tracking IT infrastructure incidents. It provides an incident register and an operational dashboard to help IT teams understand the current state of reported issues.

Developed for the **Frigga Cloud Software Developer Intern technical assessment**.

## Problem statement

Infrastructure incidents such as database failures, network interruptions and application outages can be difficult to track when reports are scattered across messages or spreadsheets. CloudOps centralizes incident records, standardizes their lifecycle and provides visibility into severity, status and resolution time.

## Features

- Dashboard with total, open, in-progress, resolved and critical incident counts, average resolution time, distribution charts and recent incidents.
- Create, view, edit and delete incidents, with confirmation before deletion.
- Categorize incidents, assign severity and record the affected service, reporter and assignee.
- Manage the incident lifecycle with server-enforced transitions and resolution notes.
- Search titles and descriptions; combine category, severity, status and assignee filters through the API.
- Server-side sorting and pagination; the UI offers page sizes of 10, 25 and 50.
- Responsive interface with loading, empty, error and notification states.
- Input validation, centralized API error handling and cancellation-safe data fetching.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, React Router 7, Vite, Tailwind CSS, Recharts, Axios |
| Backend | Node.js, Express 4, Zod 4 |
| Database | MongoDB, Mongoose 9 (MongoDB Atlas or local MongoDB) |
| Testing | Vitest, React Testing Library, happy-dom, Supertest, mongodb-memory-server |
| Development | npm workspaces, Nodemon, Concurrently, Git, Code0 VS Code extension |

## Application architecture

```mermaid
flowchart TD
    U[IT operations user] --> F[React pages and components]
    F --> H[Data hooks and Axios API client]
    H -->|HTTP / JSON| R[Express routes]
    R --> V[Zod request validation]
    V --> C[Controllers]
    C --> S[Incident services and business rules]
    S --> M[Mongoose incident model]
    M --> D[(MongoDB)]
    R -. errors .-> E[Centralized error middleware]
    S -. errors .-> E
    E -->|JSON error response| H
```

The frontend handles presentation and user interaction. Express routes validate requests before controllers delegate to services. Services enforce lifecycle rules, query incident records and calculate dashboard statistics. Mongoose defines the document schema and communicates with MongoDB. The API client converts genuine request failures into user-facing errors while preserving intentional cancellation.

## Project structure

```text
CloudOps/
├── client/
│   ├── src/
│   │   ├── api/          # Axios client and incident API functions
│   │   ├── components/   # Reusable UI components
│   │   ├── features/     # Incident form and constants
│   │   ├── hooks/        # Incident data-fetching hooks
│   │   ├── layouts/      # Application layout
│   │   ├── pages/        # Dashboard and incident screens
│   │   ├── router/       # Client-side routes
│   │   └── utils/        # Formatting helpers
│   ├── test/
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/       # Database connection
│   │   ├── constants/    # Allowed incident values
│   │   ├── controllers/  # HTTP response handling
│   │   ├── middleware/   # Validation and error handling
│   │   ├── models/       # Mongoose schema
│   │   ├── routes/       # REST endpoints
│   │   ├── services/     # Business logic and aggregation
│   │   ├── utils/
│   │   ├── validators/   # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── test/
│   ├── .env.example
│   └── package.json
├── docs/
│   └── screenshots/    # Application screenshots
├── .gitignore
├── package-lock.json
├── package.json
└── README.md
```

## Setup and installation

### Prerequisites

- Node.js 22.12 or later (the original project setup specifies testing with 22.14.0)
- npm 10 or later
- MongoDB Atlas account or a running local MongoDB instance

### 1. Clone and install

```bash
git clone https://github.com/Dnyaneshwari40/CloudOps.git
cd CloudOps
npm ci
```

Run commands from the repository root. npm workspaces install dependencies for both client and server.

### 2. Configure environment variables

Windows Command Prompt:

```cmd
copy server\.env.example server\.env
copy client\.env.example client\.env
```

macOS/Linux:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` (local database example):

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cloudops
CLIENT_URL=http://localhost:5173
```

`client/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

For MongoDB Atlas, create a cluster and database user, authorize your current IP in Network Access, and copy the driver's connection string into `MONGODB_URI`. Replace placeholders with your own credentials and database name. URL-encode special characters in the password when necessary. Keep the URI private and restrict network access to trusted IPs.

### 3. Run the application

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| React application | http://localhost:5173 |
| Express API | http://localhost:5000/api |
| API health endpoint | http://localhost:5000/api/health |

The root development command starts both workspaces. The API connects to MongoDB before listening for requests. If startup fails, check the connection string, database credentials and network access settings.

## Incident workflow

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress
    InProgress --> Resolved
    Resolved --> Open: Reopen
    state "In Progress" as InProgress
```

- New incidents always start as Open; severity defaults to Low when omitted.
- Only the displayed status transitions are allowed; saving without changing status is also supported.
- Resolving requires non-empty resolution notes and records `resolvedAt`.
- Reopening clears `resolvedAt`; existing resolution notes remain unless edited.
- Unsupported transitions return HTTP 409.

## Database design

The `Incident` Mongoose model stores the following fields:

| Field | Type / rule |
| --- | --- |
| `_id` | MongoDB ObjectId |
| `title` | Required string, 5–120 characters |
| `description` | Required string, 10–3000 characters |
| `category` | Server, Database, Network, Application, Security, Other |
| `affectedService` | Required string, 1–100 characters (API validation) |
| `severity` | Low, Medium, High, Critical |
| `status` | Open, In Progress, Resolved |
| `assignee` | Optional string, up to 100 characters |
| `reportedBy` | Required string, 2–100 characters |
| `resolutionNotes` | Optional string, up to 3000 characters; required to resolve |
| `resolvedAt` | Date or null |
| `createdAt`, `updatedAt` | Automatically managed timestamps |

The model defines compound indexes for status/severity/category/creation date and assignee/status, and a text index for title and description. Current search uses escaped case-insensitive regular expressions rather than MongoDB text search.

## REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Purpose | Success status |
| --- | --- | --- | --- |
| GET | `/health` | API health message | 200 |
| GET | `/incidents` | Search, filter, sort and paginate incidents | 200 |
| GET | `/incidents/stats` | Dashboard statistics | 200 |
| POST | `/incidents` | Create an incident | 201 |
| GET | `/incidents/:id` | Retrieve an incident | 200 |
| PUT | `/incidents/:id` | Update incident and status | 200 |
| DELETE | `/incidents/:id` | Permanently delete an incident | 204 |

### List query parameters

| Parameter | Accepted values / default |
| --- | --- |
| `page` | Positive integer up to 1,000,000; default 1 |
| `limit` | 1–50; default 10 |
| `search` | Title or description substring, up to 200 characters |
| `category`, `severity`, `status` | Allowed values from the incident schema |
| `assignee` | Exact assignee match, up to 100 characters |
| `sortBy` | createdAt, updatedAt, title, severity, category, status; default createdAt |
| `sortOrder` | asc or desc; default desc |

Example: `GET /api/incidents?category=Database&severity=Critical&page=1&limit=10`

Illustrative empty list response:

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

### Create incident

`POST /api/incidents` with `Content-Type: application/json`:

```json
{
  "title": "Database connection failure",
  "description": "The application cannot connect to the database.",
  "category": "Database",
  "affectedService": "Production database",
  "severity": "Critical",
  "assignee": "Database Operations Team",
  "reportedBy": "Operations Engineer"
}
```

Returns HTTP 201 with `{ "success": true, "data": ... }`, where `data` contains the saved incident including its ID, Open status and timestamps. The create schema does not accept status or resolution fields.

### Update incident

`PUT /api/incidents/:id` requires the core fields `title`, `description`, `category`, `affectedService`, `severity` and `reportedBy`. It also accepts optional `status`, `assignee` and `resolutionNotes`. Send the full core record with the desired changes; this is not a PATCH endpoint. Returns the updated incident in `data`.

### Dashboard statistics

`GET /api/incidents/stats` returns `success` and a `data` object containing `total`, `statusDistribution`, `severityDistribution`, `categoryDistribution` and `averageResolutionTimeMinutes`.

The average is calculated from creation to resolution for currently resolved incidents, rounded to two decimal places. It is null when there are no resolved incidents with valid timestamps. Critical counts include all statuses.

### Error handling

| Status | Meaning |
| --- | --- |
| 400 | Invalid input, malformed JSON, invalid ID or missing resolution notes |
| 404 | Incident or route not found |
| 409 | Unsupported status transition |
| 413 | Request body exceeds the configured 100 KB limit |
| 500 | Unexpected server error |

Errors use `success: false` and a message, with field-level `errors` where applicable. Successful deletion returns no response body. The health endpoint reports API responsiveness, not an independent database readiness check.

## Testing and debugging

```bash
npm run test
npm run build
npm audit
npm audit --omit=dev
```

The build command produces the frontend bundle and runs syntax checks on the backend entry files. Backend tests use an isolated temporary MongoDB instance via mongodb-memory-server; the first run may need internet access to download the MongoDB binary.

I independently ran the automated test suites and verified that all 16 frontend tests and 8 backend tests passed (24 tests in total). I also verified the frontend production build and ran both dependency security audits, which reported zero vulnerabilities. These are development-run results, not a guarantee of future dependency security.

During local backend testing on Windows, the first MongoDB binary download exceeded the Vitest setup timeout. I increased the setup hook timeout, added conditional cleanup to avoid stopping an uninitialized instance, and increased the MongoMemoryServer launch timeout. After these test-only changes, all 8 backend tests passed.

Manual verification performed during development included creating, viewing, editing, resolving, reopening and deleting incidents; dashboard updates; search and combined filters; sorting and pagination; delete cancellation; refresh and navigation. Live API requests and MongoDB Atlas connectivity were also checked.

## AI development experience — Code0

I used the required [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during development. I reviewed the application behavior through local execution, API requests and manual browser workflows rather than relying only on generated code.

| Activity | How Code0 helped | My verification and outcome |
| --- | --- | --- |
| Backend implementation | Assisted with REST routes, validation, Mongoose schema and incident service logic. | Ran the application with MongoDB Atlas and checked list, detail and statistics API responses. The incident workflows operated against persistent data. |
| Dependency remediation | Assisted with dependency upgrades and compatibility changes to address reported vulnerabilities. | Ran the application locally and independently verified the frontend production build and both npm audits. Both audits reported zero vulnerabilities. |
| Frontend implementation | Assisted with React dashboard, incident register, forms and API integration. | Manually created, viewed, edited and deleted incidents, checked dashboard synchronization and tested filters, sorting and pagination. |
| Integration debugging | Investigated false Axios cancellation errors during navigation and refresh; preserved cancellation errors and guarded inactive effects. | Repeated refreshes and navigation after the fix and confirmed the unexpected cancellation messages no longer appeared in the tested workflows. |
| Regression testing | Added HTTP cancellation and request-lifecycle tests and strengthened backend API regression coverage. | Independently ran the automated test suites and verified all 24 tests passed; also exercised the major workflows in the browser. |

The key learning was that a canceled request during React effect cleanup is not necessarily a failed API request. Preserving cancellation information and preventing stale effects from updating UI state avoids misleading errors. I also learned to distinguish database connectivity failures from frontend request-lifecycle problems.

## Application Screenshots

### 1. Dashboard

Overview of incident statistics, severity distribution, category distribution and resolution metrics.

![CloudOps Dashboard](docs/screenshots/01-dashboard.jpeg)

### 2. Incident Register

Centralized incident management with search, filtering, sorting and pagination.

![Incident Register](docs/screenshots/02-incident-register.jpeg)

### 3. Create Incident

Incident creation form with input validation and incident classification.

![Create Incident](docs/screenshots/03-create-incident.jpeg)

### 4. Incident Details

Detailed view of an incident, including severity, status, affected service and assignment information.

![Incident Details](docs/screenshots/04-incident-details.jpeg)

### 5. Edit Incident

Update existing incident information, assignment and status.

![Edit Incident](docs/screenshots/05-edit-incident.jpeg)

### 6. Resolved Incident

Resolved incident displaying resolution notes and resolution information.

![Resolved Incident](docs/screenshots/06-resolved-incident.jpeg)

### 7. Combined Filtering

Filter incidents using multiple criteria, such as category and severity.

![Incident Filtering](docs/screenshots/07-incident-filtering.jpeg)

### 8. Delete Confirmation

Confirmation dialog to prevent accidental incident deletion.

![Delete Confirmation](docs/screenshots/08-delete-confirmation.jpeg)

## Security and known limitations

- Environment files are excluded by Git; example files contain local configuration only. Never commit real database credentials.
- Helmet, configured CORS, JSON body limits, Zod validation and centralized error handling provide baseline protections.
- This is an assessment prototype without authentication, role-based authorization or an incident audit trail. Do not expose the API publicly with real operational data.
- Deletion is permanent; there is no soft-delete or restore workflow.
- Severity sorting follows MongoDB string ordering, not a custom priority ranking.
- Dashboard statistics refresh through API requests rather than real-time push notifications.
- The average resolution metric uses the original creation timestamp, including for incidents resolved again after reopening.
- No production deployment or large-scale load testing is claimed.

## Author

**Dnyaneshwari Bhausaheb Kathe**  
B.E. Information Technology  
GitHub: [Dnyaneshwari40](https://github.com/Dnyaneshwari40)
