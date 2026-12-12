# Job Application Tracker

A full-stack MERN career command center for job seekers and administrators. It provides separate user and admin portals, application and task tracking, analytics, role-based administration, and persistent audit logs.

## Live Demo & Repository

- **Live Application (Render — Frontend + Backend):** https://job-tracker-k05k.onrender.com
- **GitHub Repository:** https://github.com/naga2001mani/job-tracker-

## Features

### User Portal
- Register and sign in with a username or email.
- Track applications across bookmarked, applied, in-process, interview, negotiating, offer, rejected, and withdrawing statuses.
- Create, view, update, and delete applications and tasks.
- Use cards, table, and Kanban views.
- Review weekly goals, status analytics, activity, upcoming interviews, and sample starter data.

### Admin Portal
- Sign in through the dedicated role-protected admin portal.
- Review platform KPIs, growth, top companies, top skills, and audit activity.
- Create, inspect, update, suspend, reset passwords for, and delete users.
- Create, update, assign, and delete applications across the platform.
- Review persisted audit logs.

## Technology

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, Axios, Lucide React, custom SVG charts
- **Backend:** Node.js, Express 5, Mongoose 9
- **Database:** MongoDB
- **Security:** bcryptjs password hashing, JWT bearer authentication
- **Testing:** Node.js built-in `assert` and `fetch`

## Architecture

```mermaid
flowchart LR
  U[User/Admin Browser] -->|Vite UI| C[React Feature Modules]
  C -->|Axios + Bearer JWT| A[Express API]
  A -->|requireAuth / requireAdmin| M[Middleware]
  M --> R[Auth, Applications, Tasks, Analytics, Admin Routes]
  R --> D[(MongoDB)]
  R --> L[ActivityLog / Audit Trail]
```

The React client uses `AuthContext`, feature-sliced user/admin modules, and Axios interceptors in `client/src/services/api.js`. Interceptors attach stored JWTs and remove credentials after a 401. The Express server validates JWTs, loads the user, blocks suspended accounts, and applies admin authorization. Mongoose models persist users, applications, tasks, and audit logs.

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB or MongoDB Atlas

## Setup

1. Clone the repository and change to the project directory.
2. Configure the backend:

```powershell
cd server
copy .env.example .env
npm install
```

Set `MONGO_URL`, `JWT_SECRET`, and optional admin seed values in `server/.env`.

3. Configure the frontend:

```powershell
cd client
copy .env.example .env
npm install
```

`VITE_API_URL` defaults to `http://localhost:5001/api` when no `.env` file is present.

## Run the Application

From the repository root:

```powershell
npm start
npm run start:open
```

Or run both applications in separate terminals:

```powershell
cd server
node server.js
```

```powershell
cd client
npm run dev
```

Open `http://localhost:5173/` for the user portal and `http://localhost:5173/admin/login` for the admin portal.

## Automated Tests

With MongoDB running and the backend available on port `5001`, run:

```powershell
cd server
npm test
```

The integration script verifies health, authentication and portal rejection, application and task CRUD, admin user CRUD, audit-log access, and cleanup. Set `API_BASE_URL` if the server is hosted somewhere other than `http://localhost:5001`.

Frontend validation:

```powershell
cd client
npm run lint
npm run build
```

## Screenshots

Screenshots of the running User and Admin dashboards (`docs/screenshots/`):

![User login](docs/screenshots/01-user-login.png)
![User dashboard cards](docs/screenshots/02-user-dashboard-cards.png)
![User table, Kanban, and analytics](docs/screenshots/03-user-table-kanban-analytics.png)
![Admin overview](docs/screenshots/04-admin-overview.png)
![Admin users and audit logs](docs/screenshots/05-admin-users-crud.png)

## Known Limitations

- The primary admin seed uses fixed environment-configurable values and cannot be deleted or suspended through the admin UI.
- Password reset for users is handled by an authenticated administrator; there is no SMTP email password-reset workflow.
- `VITE_API_URL` defaults to local port `5001` and must be updated for deployed API hosts.
- The MongoDB seed and integration tests require database network access.
- Mobile layout support is provided, but the dashboard is optimized for desktop use.

## AI Development Experience (Code0)

This project was completed and independently reviewed through five Code0/Copilot development tasks:

1. **Architecture and authentication review:** Traced the React auth pages through Axios, Express auth routes, JWT middleware, and the User model. Independently confirmed bcryptjs password hashing, bearer JWT verification, suspended-account checks, and user/admin portal enforcement.
2. **Legacy file cleanup:** Audited `client/src/` imports and removed template files and assets that were no longer reachable from `App.jsx` or `main.jsx`. Independently ran lint and production build checks.
3. **Backend hardening:** Added JSON 404 handling for unknown API routes, Mongoose `CastError` handling, clean global error responses, and `.env.example` templates. Independently verified malformed IDs and unknown routes return JSON rather than HTML stack traces.
4. **Backend integration test:** Replaced the placeholder test script with a Node built-in integration script that exercises authentication, cross-portal rejection, application/task CRUD, admin user/audit behavior, and test-user cleanup.
5. **Documentation and submission:** Updated this README with setup, architecture, verification commands, screenshots, known limitations, and authentic notes about the tools and independent checks used.
