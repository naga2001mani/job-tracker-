# Project Record: Job Application Tracker (User & Admin Platform)

## 1. Project Overview

**Job Application Tracker** is a full-stack web application designed with a role-separated **User Workspace** and **Admin Console**, built with React 19, Vite 8, Tailwind CSS v4, Express 5, and MongoDB Atlas.

### Core Capabilities
- **Dual Role Authentication (MongoDB Atlas + JWT):**
  - **User Portal (`/login`, `/register`):** New users create an account (`name`, `username`, `email`, `password`) and existing users sign in with `username` or `email` + `password`.
  - **Admin Portal (`/admin/login`):** Dedicated role-guarded administrator portal verifying `role === 'admin'` on both server middleware and client routing.
- **User Dashboard:** 6-card KPI strip, Weekly Goal tracker, Status & Interest filters, live search, **Cards / Table / Kanban Board** views, **3-tab Job Detail Modal** (`General`, `Timeline`, `Documents` + Smart Paste), **Calendar & Tasks** rail, Recent Activity feed, and **User Analytics** (`DonutChart` + `AreaTrendChart`).
- **Admin Dashboard (Full Platform CRUD):** Platform KPIs & growth charts, **Users CRUD** (Create, Inspect Drawer, Edit role/status/goal/password, Delete with primary admin protection), **Global Applications CRUD** (Create/assign, Filter, Edit, Delete, Export CSV), and **System Audit Logs**.

---

## 2. System Architecture & Data Flow

```mermaid
flowchart LR
    UserUI["User Portal & Dashboard (http://localhost:5173)"] -->|"Axios + JWT Bearer"| API["Express 5 REST API (http://localhost:5001)"]
    AdminUI["Admin Portal & Console (/admin/login)"] -->|"Axios + Admin JWT"| API
    API -->|"Mongoose 9 ODM"| Atlas["MongoDB Atlas (Cluster0 / jobtracker DB)"]
```

1. **Authentication Layer (`server/middleware/auth.js`, `server/routes/auth.js`):** Passwords are hashed with `bcryptjs` (`10` salt rounds) and stored in the `users` collection in MongoDB Atlas. Sign-in issues a `7d` JWT signed with `JWT_SECRET` from `server/.env`. Every protected route checks `requireAuth` (and `status !== 'suspended'`); `/api/admin/*` additionally enforces `requireAdmin`.
2. **Primary Admin Seeding (`server/seed.js`):** Ensures the primary admin account (`hp`) exists in MongoDB Atlas on server startup and is protected from accidental deletion or demotion in Admin Users CRUD.
3. **Audit Logging (`server/utils/audit.js`):** Authentication events, user mutations, application changes, and task creations are persisted in `ActivityLog`.

---

## 3. Project Structure

```text
Job-Application-Tracker/
├── .gitignore
├── README.md
├── PROJECT_RECORD.md
├── server/
│   ├── .env                         # MONGO_URL, PORT=5001, JWT_SECRET (git-ignored)
│   ├── package.json
│   ├── server.js                    # Express app, CORS, Atlas connection, startup seed
│   ├── seed.js                      # Ensures primary admin account exists in Atlas
│   ├── middleware/
│   │   └── auth.js                  # requireAuth & requireAdmin JWT middleware
│   ├── utils/
│   │   └── audit.js                 # logActivity helper
│   ├── models/
│   │   ├── User.js                  # User & Admin accounts, roles, weeklyGoal, status
│   │   ├── JobApplication.js        # Applications, status, interest, excitement, timeline, docs
│   │   ├── Task.js                  # Follow-up tasks & priorities
│   │   └── ActivityLog.js           # System-wide audit & activity log
│   └── routes/
│       ├── auth.js                  # /api/auth (register, login, me, profile)
│       ├── applications.js          # /api/applications (user-scoped CRUD + seed-samples)
│       ├── tasks.js                 # /api/tasks (user-scoped CRUD)
│       ├── analytics.js             # /api/analytics/user (metrics, series, deadlines)
│       └── admin.js                 # /api/admin (overview, Users CRUD, Global Apps CRUD, audit-logs)
└── client/
    ├── .env                         # VITE_API_URL=http://localhost:5001/api
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx                  # Portal routing (/login, /admin/login) & role guards
        ├── index.css                # Tailwind CSS v4 + typography
        ├── constants/statuses.js    # Unified status, interest, and priority tokens
        ├── services/api.js          # Axios client + JWT request & 401 interceptors
        ├── context/
        │   ├── AuthContext.jsx      # Session state & auth actions
        │   └── ToastContext.jsx     # Toast notification provider
        ├── components/
        │   ├── layout/AppShell.jsx  # Top bar, sidebar nav, alerts, profile modal
        │   ├── ui/Primitives.jsx    # StatCard, StatusBadge, InterestBadge, StarRating, ConfirmModal
        │   └── charts/Charts.jsx    # Responsive SVG AreaTrendChart & DonutChart
        └── features/
            ├── auth/
            │   ├── UserAuthPage.jsx
            │   └── AdminLoginPage.jsx
            ├── user-dashboard/
            │   ├── UserDashboard.jsx
            │   ├── ApplicationGrid.jsx
            │   ├── ApplicationTable.jsx
            │   ├── ApplicationBoard.jsx
            │   ├── JobDetailModal.jsx
            │   ├── TaskCalendarRail.jsx
            │   └── UserAnalytics.jsx
            └── admin-dashboard/
                ├── AdminDashboard.jsx
                ├── AdminUsers.jsx
                ├── AdminApplications.jsx
                └── AdminAuditLog.jsx
```

---

## 4. Database Schemas (MongoDB Atlas)

- **`User` (`users`):** `name`, `username` (unique lowercase), `email` (unique lowercase), `passwordHash`, `role` (`'user' | 'admin'`), `status` (`'active' | 'suspended'`), `weeklyGoal`, `lastActiveAt`, `timestamps`.
- **`JobApplication` (`jobapplications`):** `userId` (ref `User`), `company`, `role`, `dateApplied`, `interviewDate`, `status` (`bookmarked`, `applied`, `in-process`, `interview`, `negotiating`, `offer`, `rejected`, `withdrawing`), `interest` (`considering`, `not-considering`), `excitementLevel` (`1–5`), `location`, `salary`, `source`, `employmentType`, `jobLink`, `tags`, `colorTag`, `notes`, `timeline` (`[{ label, date, note }]`), `documents` (`{ resumeName, resumeUrl, coverLetterNote }`), `timestamps`.
- **`Task` (`tasks`):** `userId` (ref `User`), `applicationId` (ref `JobApplication`), `title`, `dueDate`, `priority` (`high`, `medium`, `low`), `completed`, `timestamps`.
- **`ActivityLog` (`activitylogs`):** `userId`, `actorUsername`, `action`, `targetType`, `summary`, `metadata`, `timestamps`.

---

## 5. REST API Reference

| Group | Method & Path | Access | Purpose |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/register` | Public | Create new user account in MongoDB Atlas |
| Auth | `POST /api/auth/login` | Public | Sign in via username/email + password + portal check |
| Auth | `GET /api/auth/me` | Auth | Fetch current user session profile |
| Auth | `PATCH /api/auth/profile` | Auth | Update display name, weekly goal, or password |
| Apps | `GET /api/applications` | User | List user's applications (supports `status`, `interest`, `q`) |
| Apps | `POST /api/applications` | User | Create application (auto-logs timeline & activity) |
| Apps | `POST /api/applications/seed-samples` | User | Seed starter sample jobs & tasks |
| Apps | `PUT /api/applications/:id` | User/Admin | Update application & append status timeline |
| Apps | `DELETE /api/applications/:id` | User/Admin | Delete application & linked tasks |
| Tasks | `GET / POST / PATCH / DELETE /api/tasks` | User | Full CRUD for follow-up tasks |
| Analytics | `GET /api/analytics/user` | User | Status counts, weekly goal, 14-day series, interviews, activity |
| Admin | `GET /api/admin/overview` | Admin | Platform KPIs, 14-day growth, top companies & skills |
| Admin | `GET / POST / PATCH / DELETE /api/admin/users` | Admin | Full Users CRUD + Inspector Drawer (`GET /users/:id`) |
| Admin | `GET / POST / PUT / DELETE /api/admin/applications` | Admin | Full Global Applications CRUD across all users |
| Admin | `GET /api/admin/audit-logs` | Admin | Filterable platform audit stream |

---

## 6. Verification & Build Results

- **Backend API Integration:** Verified `POST /api/auth/register` (`201`), `POST /api/auth/login` (`200` for admin/user, `403` cross-portal rejection), `GET /api/admin/overview` (`403` for non-admin, `200` for admin), plus User & Admin CRUD routes against MongoDB Atlas.
- **Frontend Lint & Build:** `npm run lint` (`0` errors, `0` warnings) and `npm run build` (`vite build`, `dist/` compiled cleanly).
- **Live Browser End-to-End Verification (`http://localhost:5173/`):**
  - Verified User **Create Account**, **Load Sample Jobs**, **Add Job** (3-tab modal), **Cards / Table (5-star rating) / Kanban Board** views, **Calendar & Tasks** creation, and **User Analytics** (`DonutChart`, `AreaTrendChart`).
  - Verified `/admin/login` rejects non-admin accounts (`403`) and accepts the admin account (`hp`), followed by **Platform Overview**, **Users CRUD** (Inspect Drawer, Edit Weekly Goal, Delete), **Global Applications CRUD**, and **Audit Logs** with zero unexpected console or CORS errors.
