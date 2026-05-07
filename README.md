# SalesPipe CRM

A full-stack CRM Lead Management System built for small sales teams. Manage leads, track pipeline progress, log notes, and view a live sales dashboard.

---

## Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | React 18 + Vite, Tailwind CSS           |
| Backend    | Node.js, Express.js                     |
| Database   | PostgreSQL                              |
| Auth       | JWT (JSON Web Tokens) via `jsonwebtoken`|
| HTTP       | Axios with request/response interceptors|

---

## Features

### Core
- **Authentication** — JWT login, protected routes, auto-redirect on token expiry
- **Lead Management** — Full CRUD: create, view, edit, delete leads
- **Lead Fields** — Name, company, email, phone, source, assigned salesperson, status, deal value, timestamps
- **Lead Status** — New → Contacted → Qualified → Proposal Sent → Won / Lost
- **Lead Notes** — Add and delete timestamped notes per lead, shown in reverse chronological order
- **Dashboard** — Stat cards for total leads, each status, pipeline value, won revenue, win rate
- **Search** — Live debounced search across name, company, and email
- **Filtering** — Filter by status, source, and assigned salesperson
- **Sorting** — Click column headers to sort by name, status, deal value, or created date

### Bonus
- **CSV Export** — Download the current filtered lead list as a `.csv` file
- **Pipeline Tracker** — Visual step-by-step pipeline progress bar on lead detail page
- **Inline Status Update** — Change lead status directly from the detail page without opening a form
- **Sales Rep Leaderboard** — Dashboard widget showing leads and pipeline value per rep
- **Leads by Source chart** — Horizontal bar breakdown of lead sources on the dashboard

---

## Project Structure

```
crm-app/
├── server/                   # Express backend
│   ├── db/
│   │   ├── index.js          # PostgreSQL pool
│   │   ├── schema.sql        # Table definitions + trigger
│   │   └── seed.js           # Seed script (users + sample data)
│   ├── middleware/
│   │   └── auth.js           # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js           # POST /login, GET /me, GET /users
│   │   ├── leads.js          # CRUD + notes sub-routes
│   │   └── dashboard.js      # Aggregate stats
│   ├── index.js              # App entry point
│   ├── .env.example
│   └── package.json
│
└── client/                   # React + Vite frontend
    ├── src/
    │   ├── api/
    │   │   ├── client.js     # Axios instance with interceptors
    │   │   └── constants.js  # Statuses, sources, formatters
    │   ├── components/
    │   │   ├── Layout.jsx    # Sidebar navigation shell
    │   │   ├── LeadForm.jsx  # Create/edit modal
    │   │   └── StatusBadge.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── Leads.jsx     # Table + filters + search
    │   │   └── LeadDetail.jsx # Detail + notes + pipeline
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js        # Dev server proxy → backend
    └── package.json
```

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- PostgreSQL 14+

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/salespipe-crm.git
cd salespipe-crm
```

### 2. Database setup

Create the database in PostgreSQL:
```bash
psql -U postgres
CREATE DATABASE crm_db;
\q
```

### 3. Backend setup
```bash
cd server
npm install

# Copy and fill in environment variables
cp .env.example .env
```

Edit `server/.env`:
```
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/crm_db
JWT_SECRET=replace_with_a_long_random_secret_string
CLIENT_URL=http://localhost:5173
```

Run the seed script (creates schema + test users + sample leads):
```bash
npm run seed
```

Start the backend:
```bash
npm run dev
```

The server will be running at `http://localhost:5000`.

### 4. Frontend setup
```bash
cd ../client
npm install
npm run dev
```

The app will open at `http://localhost:5173`.

> **Note:** The Vite dev server proxies all `/api` requests to `http://localhost:5000`, so no CORS issues during development.

---

## Environment Variables

| Variable       | Description                                  | Example                                      |
|----------------|----------------------------------------------|----------------------------------------------|
| `PORT`         | Express server port                          | `5000`                                       |
| `DATABASE_URL` | Full PostgreSQL connection string            | `postgresql://postgres:pass@localhost/crm_db`|
| `JWT_SECRET`   | Secret for signing JWTs — keep this private  | `a_long_random_string`                       |
| `CLIENT_URL`   | Allowed CORS origin (frontend URL)           | `http://localhost:5173`                      |

---

## Test Login Credentials

| Field    | Value               |
|----------|---------------------|
| Email    | admin@example.com   |
| Password | password123         |

Additional test accounts (same password):
- `sarah@example.com`
- `mike@example.com`
- `emma@example.com`

---

## API Reference

| Method | Endpoint                         | Description              |
|--------|----------------------------------|--------------------------|
| POST   | `/api/auth/login`                | Log in, receive JWT      |
| GET    | `/api/auth/me`                   | Get current user         |
| GET    | `/api/auth/users`                | List all users           |
| GET    | `/api/leads`                     | List leads (filterable)  |
| POST   | `/api/leads`                     | Create lead              |
| GET    | `/api/leads/:id`                 | Get lead detail          |
| PUT    | `/api/leads/:id`                 | Update lead              |
| DELETE | `/api/leads/:id`                 | Delete lead              |
| GET    | `/api/leads/:id/notes`           | Get notes for a lead     |
| POST   | `/api/leads/:id/notes`           | Add note to lead         |
| DELETE | `/api/leads/:id/notes/:noteId`   | Delete note              |
| GET    | `/api/dashboard`                 | Dashboard stats          |

Query params for `GET /api/leads`: `status`, `source`, `assigned_to`, `search`, `sort`, `order`

---

## Known Limitations

- No password reset / forgot password flow
- No pagination (loads all matching leads at once — fine for small teams)
- No role-based access control (all authenticated users have equal access)
- No image/file attachments on leads or notes
- No email notifications or reminders
- Deployed version not included — runs locally only

---

## Reflection

Building this project reinforced several things for me:

**What went well:** Setting up the Express REST API with parameterized SQL queries felt natural. The Vite proxy configuration made local development seamless — no CORS headaches. Tailwind made it fast to build a clean, consistent UI without writing custom CSS.

**What was challenging:** Getting the SQL `GROUP BY` right in the leads list query (aggregating note counts alongside the join) took some debugging. I also had to be careful about JWT token expiry handling on the frontend — the Axios response interceptor cleanly solves the "silent redirect on 401" pattern.

**What I'd add with more time:**
- Pagination or infinite scroll on the leads table
- Role-based permissions (admin vs. salesperson views)
- Activity log to track every status change with timestamps
- Email reminders for stale leads that haven't been updated in X days
- Kanban pipeline view as an alternative to the table

**Biggest lesson:** Keeping the backend routes thin and the database schema clean from the start made the whole project much easier to extend. The trigger-based `updated_at` auto-update is a small but satisfying detail that would be easy to miss.
