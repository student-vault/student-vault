# StudentVault — Frontend

React + Vite + Tailwind dashboard for StudentVault, wired to the backend API
built in Stage 1.

## Setup

```bash
cp .env.example .env
# edit .env if your API isn't on http://localhost:5000

npm install
npm run dev        # http://localhost:5173
```

Make sure the backend is running first (`npm run dev` in `studentvault-backend`),
and that its `.env` has `CLIENT_URL=http://localhost:5173` so CORS and the
Socket.io handshake are allowed.

## Real-time sync across PCs

This is the part you asked about — when someone adds, edits, or deletes a
student on one computer, everyone else looking at the app sees it update
automatically, with no refresh needed.

**How it works:**
1. The backend keeps one Socket.io connection open per logged-in browser (see `src/lib/socket.js`).
2. Whenever a student is created, updated, deleted, or bulk-deleted, the API broadcasts a small `students:changed` event to every connected client (`src/config/socket.js` on the backend).
3. Every browser's `useRealtimeStudents()` hook (`src/hooks/useRealtimeStudents.js`) is listening for that event. When it fires, it tells React Query to refetch the student list and dashboard stats.
4. The event itself carries no student data — just "something changed" — so the actual re-fetch still goes through the normal authenticated API and respects each user's permissions.

You'll see a small "Live" indicator with a Wi-Fi icon in the top bar — it turns
amber if the socket connection drops (e.g. brief network hiccup) and
reconnects automatically.

No extra setup is needed for this to work: as long as both PCs are logged in
and pointed at the same backend, edits on one appear on the other within a
second or two.

## Pages

- `/login` — login with show/hide password, remember me
- `/` — dashboard with stat cards + recent activity
- `/students` — searchable, sortable, paginated table with bulk actions, CSV export, print, Ctrl+K search focus
- `/students/:id` — profile view/edit, encrypted credential reveal/copy/generate, copy record, delete
- `/users`, `/activity`, `/settings` — admin-only

## Docker

The repo's `studentvault-backend/docker-compose.yml` includes a `frontend`
service that expects this folder as a sibling directory
(`../studentvault-frontend`). Run `docker compose up --build` from
`studentvault-backend/` with both folders present to bring up the full stack
(Postgres + API + frontend) at once.
