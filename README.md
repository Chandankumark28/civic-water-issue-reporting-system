# 💧 AquaWatch — Civic Water Issue Reporting System

A full-stack web app where citizens report civic water problems (leaks, no supply, contamination,
sewage overflow, waterlogging…) on a live map, and municipal officers verify, assign and resolve them.

**Stack:** React 18 (Vite) · Django 5 + Django REST Framework · JWT (SimpleJWT) · SQL (SQLite by default,
PostgreSQL / MySQL via env vars) · Leaflet maps · Recharts

---

## ✨ Features

| Area | What it does |
|---|---|
| **Auth** | Register / login with JWT access + refresh tokens, automatic silent token refresh, role-based access (Citizen, Field Officer, Admin) |
| **Report issue** | Category picker, severity, description, photo upload (drag & drop), location via GPS or map click / draggable pin, reverse-geocoded address |
| **Duplicate detection** | While reporting, shows open issues within 400 m (bounding-box SQL pre-filter + haversine distance) |
| **Live map** | All issues as colour-coded pins (by status) with category icons, filters, search, sidebar list with fly-to |
| **Issue tracking** | Detail page with status timeline (full audit log), comments, upvotes, directions, edit/delete while pending |
| **Officer dashboard** | KPIs, 30-day reported vs resolved trend, status & category charts, ward performance (raw SQL), issue queue with inline status change and officer assignment |
| **Transparency** | Public stats endpoint and public issue browsing; editing requires login |

## 🗂 Project structure

```
civic-water-reporter/
├── backend/                 Django REST API
│   ├── config/              settings (JWT, CORS, DB switch), urls
│   ├── accounts/            custom User model (roles), register/login/me/officers APIs
│   └── issues/              Issue, Comment, StatusLog models; viewset, filters, permissions,
│                            geo helpers, raw-SQL reporting (queries.py), seed command, tests
├── frontend/                React + Vite SPA
│   └── src/
│       ├── api/client.js    axios instance + JWT refresh interceptor
│       ├── context/         AuthContext
│       ├── components/      Navbar, IssueCard, badges, map pins, pagination…
│       └── pages/           Home, Login, Register, MapPage, ReportIssue, IssuesList,
│                            IssueDetail, MyReports, Dashboard, Profile
└── start.bat                one-click launcher (Windows)
```

## 🚀 Run it

**Easiest (Windows):** double-click `start.bat`. It sets everything up on the first run and opens http://localhost:5173.

**Manual:**

```bash
# Backend  (terminal 1)
cd backend
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo       # demo users + 45 realistic issues around Bengaluru
python manage.py runserver 8000

# Frontend (terminal 2)
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

### Demo accounts (created by `seed_demo`)

| Role | Username | Password |
|---|---|---|
| Citizen | `citizen` | `citizen123` |
| Field Officer | `officer` | `officer123` |
| Admin (also Django admin at `/admin`) | `admin` | `admin123` |

The login page has one-click buttons for each.

### Run the tests

```bash
cd backend
venv\Scripts\python manage.py test
```

### Use PostgreSQL or MySQL instead of SQLite

```bash
set DB_ENGINE=postgres   # or mysql
set DB_NAME=civic_water
set DB_USER=postgres
set DB_PASSWORD=yourpassword
pip install psycopg[binary]    # or mysqlclient
python manage.py migrate
```

## 🔌 REST API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register/` | – | Create citizen account, returns tokens |
| POST | `/api/auth/login/` | – | Returns `access`, `refresh`, `user` |
| POST | `/api/auth/refresh/` | – | Rotate refresh token |
| GET/PATCH | `/api/auth/me/` | JWT | Current user profile |
| POST | `/api/auth/change-password/` | JWT | Change password |
| GET | `/api/auth/officers/` | Staff | Officers for assignment |
| GET | `/api/issues/` | – | List (filters: `status`, `category`, `severity`, `ward`, `open`, `mine`, `assigned_to_me`, `search`, `ordering`, `page`) |
| POST | `/api/issues/` | JWT | Create (multipart, optional `image`) |
| GET/PATCH/DELETE | `/api/issues/{id}/` | owner (pending) / staff | Detail incl. status history |
| GET | `/api/issues/map/` | – | Lightweight unpaginated markers |
| GET | `/api/issues/nearby/?lat=&lng=&radius=` | – | Open issues within radius (km) |
| POST | `/api/issues/{id}/upvote/` | JWT | Toggle upvote |
| GET/POST | `/api/issues/{id}/comments/` | JWT to post | Discussion |
| POST | `/api/issues/{id}/status/` | Staff | Change status, add note, assign officer |
| GET | `/api/stats/` | – | Dashboard aggregates, 30-day trend, ward performance |

## 🧱 Database design

- **accounts_user** — custom user with `role`, `phone`, `ward`; unique email.
- **issues_issue** — title, description, category, severity, status, latitude/longitude, address, ward, image,
  reporter FK, assigned_to FK, timestamps. Indexed on status, category, severity, ward, created_at and (latitude, longitude).
- **issues_issue_upvotes** — M2M join table.
- **issues_comment** — threaded discussion per issue.
- **issues_statuslog** — audit trail of every status transition (who, when, note).

Reporting uses ORM aggregation (`Count` with `filter=`, `TruncDate`) plus a hand-written, parameterised SQL
query (`issues/queries.py`) for ward performance that runs unchanged on SQLite, PostgreSQL and MySQL.
List endpoints use `select_related` + annotated counts and a single bulk query for "has upvoted" to avoid N+1 queries.
