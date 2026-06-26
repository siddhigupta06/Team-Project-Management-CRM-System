# TeamCRM — Team Project Management & CRM System

A full-stack **Team Project Management & CRM** application built with **React, Node.js, Express, MongoDB, Tailwind CSS, and Socket.io**.

It combines a Kanban-style project/task tracker with a lightweight CRM (clients, pipeline, interaction timeline), real-time notifications, role-based access control, and an analytics dashboard.

---

## Table of Contents

1. [Feature Overview](#feature-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Getting Started](#getting-started)
7. [Environment Variables](#environment-variables)
8. [Seed Data & Demo Accounts](#seed-data--demo-accounts)
9. [Roles & Permissions](#roles--permissions)
10. [API Documentation](#api-documentation)
11. [Real-Time Events (Socket.io)](#real-time-events-socketio)
12. [Data Model](#data-model)
13. [Security Practices](#security-practices)
14. [Design Decisions & Scalability](#design-decisions--scalability)
15. [Possible Improvements](#possible-improvements)

---

## Feature Overview

### Authentication & Authorization
- User registration & login (JWT)
- **Short-lived access token** (memory) + **refresh token** (httpOnly cookie) with silent refresh & rotation
- Logout with server-side token invalidation (`tokenVersion`)
- Role-Based Access Control: **Admin**, **Manager**, **Developer**
- Protected & role-gated routes (client + server)

### Project & Task Management
- Create / edit / delete projects, archive, priorities & statuses
- Add / remove team members (with project lead role)
- Create, assign, edit & delete tasks
- **Status workflow** with enforced transitions: `Backlog → In Progress → Completed`
- Drag-and-drop Kanban board
- Filtering (status, priority, assignee, tags, search) & pagination
- Task comments

### CRM Module
- Client profiles (CRUD)
- Status pipeline: **Lead → Prospect → Customer**
- Log interactions: **Call / Email / Meeting / Note**
- Chronological interaction timeline
- Deal value & pipeline metrics

### Real-Time Notifications
- Socket.io integration (JWT-authenticated sockets)
- Notifications on task assignment, status updates, comments, project membership
- In-app toast + notification center with unread badge

### Dashboard & Analytics
- KPI overview (projects, tasks, completion rate, overdue, pipeline value)
- Task status chart (donut)
- Team workload chart (bar)
- Client pipeline breakdown & business metrics

### Bonus features included
- **Activity logs** (audit trail)
- **Task comments**
- **Search** (projects, tasks, clients, users)
- **Team profiles** & avatar customization
- **Advanced filtering** + pagination across all lists

---

## Tech Stack

| Layer        | Technology |
|--------------|-----------|
| Frontend     | React 18, Vite, React Router, Redux Toolkit + **RTK Query**, Tailwind CSS, Recharts, socket.io-client, react-hot-toast |
| Backend      | Node.js, Express, Mongoose, Socket.io |
| Database     | MongoDB |
| Auth         | JWT (access + refresh), bcryptjs |
| Validation   | express-validator |
| Security     | helmet, cors, express-rate-limit, express-mongo-sanitize, httpOnly cookies |

---

## Architecture

```
┌──────────────────────────┐         REST (JSON) + JWT          ┌──────────────────────────┐
│        React SPA          │ ─────────────────────────────────▶ │      Express API          │
│  (Vite + Redux Toolkit /  │ ◀───────────────────────────────── │  Controllers / Services   │
│   RTK Query + Tailwind)   │                                     │   Middleware / Models     │
│                           │ ◀──────── Socket.io (WS) ─────────▶ │      Socket layer         │
└──────────────────────────┘                                     └────────────┬─────────────┘
                                                                               │ Mongoose
                                                                               ▼
                                                                        ┌────────────┐
                                                                        │  MongoDB   │
                                                                        └────────────┘
```

**Backend** follows a layered structure: `routes → middleware (auth/validation) → controllers → services → models`. Cross-cutting concerns (errors, auth, pagination, responses) live in dedicated middleware/utils so controllers stay thin and consistent.

**Frontend** is organised by **feature folders**. Server state is managed entirely by **RTK Query** (caching, tag-based invalidation, loading/error states), while a small `auth` slice holds the in-memory session. This gives a single, scalable data-fetching paradigm instead of hand-rolled fetch/loading code in every component.

---

## Project Structure

```
.
├── server/                        # Express + MongoDB API
│   ├── src/
│   │   ├── config/                # env, db, roles
│   │   ├── controllers/           # request handlers
│   │   ├── middleware/            # auth, validation, error handling
│   │   ├── models/                # Mongoose schemas
│   │   ├── routes/                # route definitions (v1)
│   │   ├── services/              # access, notification, activity logic
│   │   ├── socket/                # socket.io setup & emitters
│   │   ├── utils/                 # ApiError, ApiResponse, token, pagination, seed
│   │   ├── validators/            # express-validator rule sets
│   │   ├── app.js                 # express app factory
│   │   └── server.js              # http + socket bootstrap
│   └── .env.example
│
└── client/                        # React + Vite frontend
    ├── src/
    │   ├── app/store.js           # Redux store
    │   ├── components/            # reusable UI + layout
    │   ├── features/              # auth, projects, tasks, clients, users, notifications, dashboard
    │   │   └── api/apiSlice.js    # RTK Query base (with token refresh)
    │   ├── hooks/                 # useDebounce, etc.
    │   ├── lib/                   # constants, socket, helpers
    │   ├── pages/                 # route pages
    │   ├── routes/                # ProtectedRoute
    │   ├── App.jsx
    │   └── main.jsx
    └── .env.example
```

---

## Prerequisites

> **Important:** This project uses modern tooling (Vite, ES Modules, Mongoose 8).
> Please use **Node.js 18 LTS or newer** and **npm 9+**. Older Node versions (e.g. 10/14/16) will not run Vite or the backend.

- **Node.js ≥ 18** — https://nodejs.org
- **MongoDB** — either:
  - Local install (`mongodb://127.0.0.1:27017`), or
  - A free **MongoDB Atlas** cluster (https://www.mongodb.com/atlas)

Check your version:

```bash
node --version   # should print v18.x or higher
```

---

## Getting Started

Clone the repository, then set up the backend and frontend (two terminals).

### 1. Backend

```bash
cd server
cp .env.example .env          # then edit .env (see below)
npm install
npm run seed                  # optional: load demo data + accounts
npm run dev                   # starts API on http://localhost:5000
```

### 2. Frontend

```bash
cd client
cp .env.example .env          # defaults work out-of-the-box via dev proxy
npm install
npm run dev                   # starts app on http://localhost:5173
```

Open **http://localhost:5173**.

> The Vite dev server proxies `/api` and `/socket.io` to `http://localhost:5000`, so no CORS configuration is needed during development.

### Production build (frontend)

```bash
cd client
npm run build       # outputs to client/dist
npm run preview     # preview the production build
```

---

## Environment Variables

### `server/.env`

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | `development` / `production` | `development` |
| `PORT` | API port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/teamcrm` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | *(long random string)* |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | *(long random string)* |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `REFRESH_COOKIE_NAME` | Refresh cookie name | `jid` |
| `SEED_PASSWORD` | Password for seeded demo users | `Password123!` |

Generate strong secrets:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### `client/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base origin. Leave **blank** in dev to use the Vite proxy. |
| `VITE_SOCKET_URL` | Socket origin. Leave **blank** in dev. |

---

## Seed Data & Demo Accounts

Running `npm run seed` (in `server/`) wipes the core collections and inserts demo users, projects, tasks, clients, and interactions.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@teamcrm.dev` | `Password123!` |
| Manager | `manager@teamcrm.dev` | `Password123!` |
| Developer | `dev1@teamcrm.dev` | `Password123!` |
| Developer | `dev2@teamcrm.dev` | `Password123!` |

> Without seeding, the **first account you register becomes the Admin** (bootstrap rule); subsequent self-registrations default to Developer.

---

## Roles & Permissions

| Capability | Admin | Manager | Developer |
|---|:---:|:---:|:---:|
| View projects they belong to | ✅ (all) | ✅ | ✅ |
| Create projects | ✅ | ✅ | ❌ |
| Edit/Delete project | ✅ | ✅ (owner/lead) | ❌ |
| Manage project members | ✅ | ✅ (owner/lead) | ❌ |
| Create/assign/edit tasks | ✅ | ✅ | ✅ (in their projects) |
| Move task status | ✅ | ✅ | ✅ |
| Delete task | ✅ | owner/lead/creator | creator |
| CRM (clients & interactions) | ✅ (all) | ✅ (own) | ❌ |
| User administration (roles, activate) | ✅ | ❌ | ❌ |

---

## API Documentation

**Base URL:** `http://localhost:5000/api/v1`

All protected endpoints require an `Authorization: Bearer <accessToken>` header. The refresh token is handled automatically via an httpOnly cookie.

**Standard response envelope:**

```jsonc
// success
{ "success": true, "message": "OK", "data": { /* ... */ }, "meta": { /* pagination */ } }

// error
{ "success": false, "message": "Validation failed", "details": [ { "field": "email", "message": "..." } ] }
```

**Pagination query params:** `?page=1&limit=10&sort=-createdAt` → `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`

### Auth — `/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Register (`name`, `email`, `password`) |
| POST | `/auth/login` | – | Login (`email`, `password`) → access token + sets refresh cookie |
| POST | `/auth/refresh` | cookie | Rotate access (& refresh) token |
| POST | `/auth/logout` | – | Clear cookie, revoke refresh tokens |
| GET | `/auth/me` | ✅ | Current user |

### Users — `/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/users` | ✅ | List users (`search`, `role`, `active`, pagination) |
| GET | `/users/:id` | ✅ | User profile + workload |
| PATCH | `/users/me` | ✅ | Update own profile (`name`, `title`, `avatarColor`) |
| PATCH | `/users/:id/role` | Admin | Change a user's role |
| PATCH | `/users/:id/status` | Admin | Activate / deactivate user |

### Projects — `/projects`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/projects` | ✅ | List (`status`, `priority`, `archived`, `search`, pagination) |
| POST | `/projects` | Admin/Manager | Create project |
| GET | `/projects/:id` | member | Get project + task stats |
| PATCH | `/projects/:id` | owner/lead/Admin | Update project |
| DELETE | `/projects/:id` | owner/lead/Admin | Delete project (cascades tasks) |
| POST | `/projects/:id/members` | owner/lead/Admin | Add member (`userId`, `role`) |
| DELETE | `/projects/:id/members/:userId` | owner/lead/Admin | Remove member |

### Tasks — `/tasks` and `/projects/:projectId/tasks`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/tasks` | ✅ | Global list across visible projects (`status`, `priority`, `assignee=me`, `tags`, `dueBefore`, `search`, pagination) |
| GET | `/projects/:projectId/tasks` | member | Tasks within a project |
| POST | `/tasks` *(or nested)* | member | Create task (`project`, `title`, `assignee`, ...) |
| GET | `/tasks/:id` | member | Task + comments |
| PATCH | `/tasks/:id` | member | Update fields / reassign |
| PATCH | `/tasks/:id/status` | member | Change status (enforces workflow) |
| DELETE | `/tasks/:id` | creator/owner/lead/Admin | Delete task |
| GET | `/tasks/:id/comments` | member | List comments |
| POST | `/tasks/:id/comments` | member | Add comment (`body`) |

### Clients (CRM) — `/clients`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/clients` | Admin/Manager | List (`status`, `search`, pagination) |
| POST | `/clients` | Admin/Manager | Create client |
| GET | `/clients/:id` | owner/Admin | Client + interaction timeline |
| PATCH | `/clients/:id` | owner/Admin | Update client / change status |
| DELETE | `/clients/:id` | owner/Admin | Delete client (cascades interactions) |
| GET | `/clients/:id/interactions` | owner/Admin | List interactions |
| POST | `/clients/:id/interactions` | owner/Admin | Log interaction (`type`, `subject`, `notes`) |
| DELETE | `/clients/:id/interactions/:interactionId` | owner/Admin | Delete interaction |

### Notifications — `/notifications`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/notifications` | ✅ | List (`unread=true`, pagination) + `unreadCount` |
| GET | `/notifications/unread-count` | ✅ | Unread count |
| PATCH | `/notifications/:id/read` | ✅ | Mark one read |
| PATCH | `/notifications/read-all` | ✅ | Mark all read |
| DELETE | `/notifications/:id` | ✅ | Delete notification |

### Dashboard — `/dashboard`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/dashboard/summary` | ✅ | KPIs, task status, team workload, pipeline, recent tasks |
| GET | `/dashboard/activity` | ✅ | Activity log feed (pagination) |

### Example requests

```bash
# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@teamcrm.dev","password":"Password123!"}'

# Create a task (use the accessToken from the login response)
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"project":"<PROJECT_ID>","title":"Set up CI","priority":"high"}'
```

---

## Real-Time Events (Socket.io)

The socket connection is authenticated with the JWT access token (`auth.token`). Each user joins a private room `user:<id>`; project pages join `project:<id>`.

| Event | Direction | Payload | Purpose |
|---|---|---|---|
| `project:join` / `project:leave` | client → server | `projectId` | Subscribe to a project's task events |
| `notification:new` | server → client | notification | New notification for the user |
| `task:created` / `task:updated` / `task:deleted` | server → client | task / `{ id }` | Live board updates within a project room |

---

## Data Model

```
User    1───* Project (owner)        Project *───* User (members[])
Project 1───* Task                   Task    *───1 User (assignee)
Task    1───* Comment
Client  1───* Interaction            Client  *───1 User (owner)
User    1───* Notification           ActivityLog *──1 User (actor)
```

Key collections: **User, Project, Task, Comment, Client, Interaction, Notification, ActivityLog**. Indexes are defined on hot query paths (status, assignee, project, owner) plus text indexes for search.

---

## Security Practices

- **Password hashing** with bcrypt (salted, 10 rounds); passwords never selected by default.
- **JWT split tokens**: short-lived access token kept in memory (not localStorage → reduces XSS theft), long-lived refresh token in an **httpOnly, sameSite** cookie with a scoped path.
- **Token rotation & revocation** via `tokenVersion` (logout / deactivation invalidates sessions).
- **RBAC** enforced by middleware + per-resource ownership checks.
- **Input validation** on every write (express-validator) + Mongoose schema validation.
- **NoSQL injection protection** (`express-mongo-sanitize`), **secure headers** (`helmet`), **rate limiting** (global + stricter auth limiter), **CORS** allow-list.
- **Centralized error handling** that hides stack traces & internals in production.

---

## Design Decisions & Scalability

- **RTK Query everywhere** for server state: declarative caching, tag-based invalidation, automatic refetching, and consistent loading/error handling — far more scalable than ad-hoc fetch logic.
- **Layered backend** (routes → middleware → controllers → services → models) keeps controllers thin and business rules reusable/testable.
- **Single dashboard aggregation endpoint** uses MongoDB aggregation pipelines so the client makes one request instead of many.
- **Pagination + indexes** on all list endpoints to keep queries bounded as data grows.
- **Stateless API + room-based sockets**: horizontally scalable behind a load balancer; sockets can scale out with a Redis adapter (see below).
- **Config & secrets via env**, fail-fast validation on boot.

---

## Possible Improvements

Given more time, natural next steps would be:

- File uploads (avatars, task attachments) via S3-compatible storage
- Redis Socket.io adapter + caching layer for multi-instance scaling
- Automated tests (Jest + Supertest for API, React Testing Library for UI) and CI
- Full-text search via MongoDB Atlas Search or Elasticsearch
- Email notifications & digest summaries
- Refresh-token persistence/blacklist in a store for finer-grained session control
- Dockerfile + docker-compose for one-command setup

---

## Scripts Reference

**Backend (`server/`)**

| Script | Description |
|---|---|
| `npm run dev` | Start API with nodemon |
| `npm start` | Start API |
| `npm run seed` | Seed demo data |

**Frontend (`client/`)**

| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |

---

Built as a coding assignment — focused on architecture, code quality, security, and a clean user experience.
