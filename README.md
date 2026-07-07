# StudentVault — Backend (Stage 1: Foundation)

This is the backend foundation for StudentVault: database schema, migrations,
seed data, and a full authenticated REST API. The frontend (React dashboard,
student table, profile pages, etc.) is built in the next stage.

## What's included

- **Prisma schema** — `User`, `Student`, `RefreshToken`, `ActivityLog`, `Setting`, `Backup` models, fully normalized.
- **Auth** — JWT access + refresh tokens in httpOnly cookies, bcrypt password hashing, rate-limited login.
- **RBAC** — Admin vs Staff roles; Staff can be individually granted delete permission.
- **Encrypted student credentials** — stored fields (`password` on a student record) are encrypted at rest with AES-256-GCM. Plaintext is only ever returned through a single audited endpoint (`GET /api/students/:id/credential`), never in list/detail responses.
- **Audit logging** — every login, CRUD action, credential reveal, export, and admin action is recorded with user, IP, and timestamp.
- **Backups** — manual backup/restore via `pg_dump`/`pg_restore`, tracked in the `Backup` table.
- **Security middleware** — Helmet, CORS locked to `CLIENT_URL`, general + login-specific rate limiting, centralized error handling.
- **Docker** — `Dockerfile` + `docker-compose.yml` (Postgres + API).

## Setup

```bash
cp .env.example .env
# then edit .env:
#  - set a real DATABASE_URL
#  - generate JWT_ACCESS_SECRET / JWT_REFRESH_SECRET (openssl rand -hex 64)
#  - generate CREDENTIAL_ENCRYPTION_KEY (openssl rand -base64 32)

npm install
npm run prisma:migrate     # creates tables
npm run prisma:seed        # creates sample admin/staff users + sample students
npm run dev                 # starts on http://localhost:5000
```

### Sample accounts (seed data)

| Username | Password           | Role  |
|----------|--------------------|-------|
| admin    | ChangeMe!Admin123  | ADMIN |
| staff    | ChangeMe!Staff123  | STAFF |

**Change these immediately in any real deployment.**

## Running with Docker

```bash
docker compose up --build
```

The API container runs `prisma migrate deploy` automatically on startup. Run
the seed manually the first time:

```bash
docker compose exec api npm run prisma:seed
```

## API overview

| Method | Path | Access | Description |
|---|---|---|---|
| POST | /api/auth/login | Public (rate-limited) | Login, sets cookies |
| POST | /api/auth/refresh | Public | Refresh access token |
| POST | /api/auth/logout | Authenticated | Revoke session |
| GET | /api/auth/me | Authenticated | Current user |
| GET | /api/students | Authenticated | List/search/filter/sort/paginate |
| GET | /api/students/:id | Authenticated | Student detail (no credential) |
| GET | /api/students/:id/credential | Authenticated | Reveal decrypted credential (audit-logged) |
| GET | /api/students/generate-credential | Authenticated | Generate a strong random password |
| POST | /api/students | Authenticated | Create student |
| PUT | /api/students/:id | Authenticated | Update student |
| DELETE | /api/students/:id | Delete-permitted | Delete student |
| POST | /api/students/bulk-delete | Delete-permitted | Bulk delete |
| GET | /api/students/export/csv | Authenticated | CSV export |
| GET | /api/dashboard/stats | Authenticated | Dashboard cards + recent activity |
| GET | /api/activity-log | Admin | Full audit log |
| GET/POST/PUT/DELETE | /api/users | Admin | User management |
| GET/PUT | /api/settings | Admin | App settings |
| GET/POST | /api/backups | Admin | List / create backup |
| POST | /api/backups/:id/restore | Admin | Restore from backup |

## Security notes

- Student credentials are never included in list or detail responses — only
  the dedicated reveal endpoint returns plaintext, and every call to it is
  audit-logged with the acting user, IP address, and timestamp.
- Refresh tokens are stored server-side as SHA-256 hashes, not raw tokens, so a
  database leak alone doesn't yield usable sessions.
- Passwords (both staff login and student stored credentials) are never
  logged. Only the fact that a reveal occurred is logged, not the value.
- Set `COOKIE_SECURE=true` and serve over HTTPS in production.

## Next stage

Stage 2 will add the React/Vite/Tailwind frontend: login page, dashboard,
student table (TanStack Table), student profile page, add-student modal, and
settings page, wired up to this API.
