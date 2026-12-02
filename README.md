# StorePulse — Full-Stack Store Rating Platform

A full-stack web application built with **Express.js**, **MySQL 8.0**, and **React (Vite)** that enables users to submit and manage ratings (1–5) for registered stores across three distinct role-based experiences: **System Administrator**, **Normal User**, and **Store Owner**.

---

## Tech Stack

- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `mysql2/promise`, `helmet`, `cors`
- **Database**: MySQL 8.0 (normalized 3NF schema with foreign keys, unique constraints, and `CHECK` constraints)
- **Frontend**: React 19, React Router DOM, Vite

---

## Project Structure

```text
store-rating-platform/
├── docker-compose.yml            # Optional MySQL 8.0 container
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                # Express app configuration
│   │   ├── server.js             # HTTP server entrypoint
│   │   ├── config/               # Env & MySQL connection pool
│   │   ├── constants/            # Role enums & labels
│   │   ├── controllers/          # Route handlers
│   │   ├── db/
│   │   │   ├── schema.sql        # Normalized MySQL DDL
│   │   │   ├── migrate.js        # Database & table creation script
│   │   │   └── seed.js           # Sample users, stores & ratings
│   │   ├── middleware/           # Auth, RBAC, validation & error handling
│   │   ├── routes/               # REST API routes (/api/*)
│   │   ├── services/             # Business logic & SQL queries
│   │   ├── utils/                # Safe sorting & SQL LIKE helpers
│   │   └── validators/           # Strict form & payload validation
│   └── tests/                    # Unit & API integration tests
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js            # Proxies /api to http://localhost:5000
    └── src/
        ├── api/                  # Fetch client with JWT bearer auth
        ├── components/           # SortableTable, ModalDialog, Navbar, FormField, StarRating
        ├── context/              # AuthContext
        ├── pages/                # Login, Signup, AdminDashboard, UserStores, OwnerDashboard
        ├── styles/               # Design tokens & responsive accessible CSS
        └── utils/                # Shared validation & Intl.Collator sorting
```

---

## Form Validation Rules

Enforced consistently on both client and server:
- **Name**: Minimum 20 characters, Maximum 60 characters
- **Address**: Required, Maximum 400 characters
- **Password**: 8–16 characters, must include at least 1 uppercase letter and 1 special character
- **Email**: Standard email format validation
- **Rating**: Whole number between `1` and `5`

---

## Setup & Running Locally

### 1. Configure Database

**Option A — Use your existing local MySQL 8.0 server:**
1. Open `backend/.env` and set `DB_USER` and `DB_PASSWORD` (and `DB_HOST` / `DB_PORT` if non-default).

**Option B — Use Docker Compose:**
```bash
docker compose up -d
```
Then set `DB_USER=app_user` and `DB_PASSWORD=app_password` in `backend/.env`.

### 2. Install Dependencies, Migrate, and Seed

```bash
# Backend
cd backend
npm install
npm run db:migrate
npm run db:seed

# Frontend
cd ../frontend
npm install
```

### 3. Start Development Servers

In one terminal:
```bash
cd backend
npm run dev
```

In a second terminal:
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Seeded Demo Accounts

All seeded accounts use the password: `Password@123`

- **System Administrator**: `admin@storerating.local`
- **Normal User**: `jonathan.anderson@storerating.local`
- **Store Owner**: `owner.greenfield@storerating.local`

---

## Running Tests & Production Build

```bash
# Backend unit & API tests
cd backend
npm test

# Frontend production build
cd ../frontend
npm run build
```
