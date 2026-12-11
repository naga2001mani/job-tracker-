# Job Application Tracker (User & Admin Dashboards)

A full-stack career command center and administrative platform built with React 19, Vite, Tailwind CSS v4, Express 5, and MongoDB Atlas.

## Features
- **Separate Authentication Portals (MongoDB Atlas + JWT + bcryptjs):**
  - **User Portal (`/login`, `/register`):** Create Account (Sign Up) for new users and Sign In (Username or Email + Password) for existing users.
  - **Admin Portal (`/admin/login`):** Dedicated role-guarded login for administrators (`role: 'admin'`).
- **User Dashboard (`/dashboard`, `/analytics`, `/tasks`):**
  - 6-card KPI summary strip, Weekly Goal progress bar, and one-click sample starter pack.
  - Multi-view workspace: **Cards View**, **Table View** (with 5-star Excitement Level & Interest badges), and **Kanban Board View**.
  - **3-Tab Job Detail Modal:** General details (+ Smart Paste snippet extractor), Timeline milestones, and Documents.
  - **Calendar & Tasks Rail:** Mini 7-day calendar, priority tasks checklist, and Recent Activity feed.
  - **Analytics:** Interactive SVG Status Donut Chart, 14-day Velocity Area Chart, Response Rate, and Upcoming Interviews.
- **Admin Dashboard (`/admin`):**
  - **Platform Overview:** Total/Active Users, Tracked Applications, Interview+ Rate, Offers Secured, 14-day Growth Chart, Top Target Companies, Top Skills, and Audit feed.
  - **Users CRUD:** Create, inspect (slide-over User Inspector Drawer), edit (role, status, weekly goal, password reset), and delete accounts.
  - **Global Applications CRUD:** Create/assign, filter by user/status/search, edit, delete, and export CSV across all users.
  - **Audit Logs:** Chronological security & mutation trail persisted in MongoDB Atlas.

## Tech Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Axios, Lucide Icons, Custom SVG Charts
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB Atlas

## Getting Started

### Backend Setup (`server/`)
```bash
cd server
npm install
# Create .env with:
# MONGO_URL=mongodb+srv://<db_username>:<db_password>@<cluster-host>/jobtracker?retryWrites=true&w=majority
# PORT=5001
# JWT_SECRET=<your-secret-key>
node server.js
```

### Frontend Setup (`client/`)
```bash
cd client
npm install
# Optional .env:
# VITE_API_URL=http://localhost:5001/api
npm run dev
```

## API Overview
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/profile`
- **Applications (User):** `GET/POST /api/applications`, `POST /api/applications/seed-samples`, `GET/PUT/DELETE /api/applications/:id`
- **Tasks (User):** `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id`
- **Analytics (User):** `GET /api/analytics/user`
- **Admin (Role-Guarded):** `GET /api/admin/overview`, `GET/POST /api/admin/users`, `GET/PATCH/DELETE /api/admin/users/:id`, `GET/POST /api/admin/applications`, `PUT/DELETE /api/admin/applications/:id`, `GET /api/admin/audit-logs`
