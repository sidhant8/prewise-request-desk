# Request Desk

A compact request-management application for the Prewise Digital full-stack assignment. Creators prepare and submit drafts; reviewers approve or reject submitted requests. Status changes and authorization are enforced by the API.

**Live application:** [prewise-request-desk.vercel.app](https://prewise-request-desk.vercel.app)

## Quick start

Requires Node.js 22+ and npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The application opens a login page. Choose a demo account to autofill its email and password, then sign in. Sign out from the sidebar to switch accounts. The Creator account is `creator@requestdesk.test` / `Creator@123`; the Reviewer account is `reviewer@requestdesk.test` / `Reviewer@123`. The local demo includes five sample records and needs no external infrastructure. In-memory changes are lost when the server restarts.

## Configure PostgreSQL (Supabase)

1. Create a Supabase project.
2. Run `supabase/schema.sql` in its SQL Editor. This creates the two tables, indexes, demo users and enables row-level security.
3. Add your project URL and server-only secret key (or legacy service role key) to `.env.local`.
4. Add a strong session secret (`openssl rand -hex 32`).
5. Restart the app. The dashboard uses persistent database rows; create a request to get started.

| Environment variable        | Purpose                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `SUPABASE_URL`              | Supabase project URL                                       |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only database credential                            |
| `SESSION_SECRET`            | HMAC signing key for demo sessions; required in production |
| `OPENAI_API_KEY`            | Server-only credential for structured extraction           |
| `OPENAI_MODEL`              | Extraction model, defaults to `gpt-4.1-mini`               |

For AI extraction, open New request, choose Extract with AI, enter a natural-language request and extract. The API requests a strict JSON schema, then validates the returned title and description with Zod. Review the populated draft fields before saving. Manual creation remains available when the AI key is missing.

## Architecture

- `app/page.tsx` protects the dashboard route. `app/dashboard.tsx` contains the responsive dashboard and request detail/create panel; `app/login/` contains the login page.
- `app/api/` contains Next.js App Router HTTP handlers.
- `lib/workflow.ts` contains the domain types, Zod schemas and centralized transition rules shared by the UI and API.
- `lib/session.ts` signs and verifies HTTP-only demo-account cookies; role and user ID are derived on the server.
- `lib/store.ts` handles storage and concurrency. Supabase writes use the previously read status as a condition, so simultaneous or stale reviewer decisions cannot overwrite each other. The local repository uses a process-local map.
- `lib/api.ts` maps errors to structured JSON and HTTP status codes.

### Workflow and assumptions

| Current status | Next status | Authorized role |
| -------------- | ----------- | --------------- |
| Draft          | Submitted   | Creator (owner) |
| Draft          | Cancelled   | Creator (owner) |
| Submitted      | Approved    | Reviewer        |
| Submitted      | Rejected    | Reviewer        |
| Submitted      | Cancelled   | Creator (owner) |

Approved, Rejected and Cancelled are terminal states. The cancellation criterion says before approval; this implementation treats settled rejections as terminal as well. Reviewers see non-draft requests. Creators see their own requests. The PRD permits in-memory storage, while the recruitment email asks for PostgreSQL and structured LLM extraction, so both are supported.

The two demo accounts use publicly provided evaluation credentials. The server checks the submitted email and password, then issues a signed HTTP-only session cookie. Roles are derived from that session. A multi-user production deployment would use Supabase Auth with verified identities and assigned roles, individual credentials, and per-user database access policies. The service role key must never be exposed to the browser.

### API

| Method | Route                          | Purpose                                                   |
| ------ | ------------------------------ | --------------------------------------------------------- |
| GET    | `/api/session`                 | Get current user                                          |
| POST   | `/api/session`                 | Sign in (`{ "email": "...", "password": "..." }`)         |
| DELETE | `/api/session`                 | Sign out and clear session                                |
| GET    | `/api/requests`                | List visible requests                                     |
| POST   | `/api/requests`                | Create draft (`{ "title": "...", "description": "..." }`) |
| PATCH  | `/api/requests/:id/transition` | Apply transition (`{ "status": "Submitted" }`)            |
| POST   | `/api/extract`                 | Extract draft fields (`{ "text": "..." }`)                |

Errors use `{ "error": { "code": "...", "message": "...", "details": [...] } }`. Validation errors return 400, absent sessions 401, permission failures 403, missing requests 404, invalid or conflicting transitions 409, and unavailable configuration 503.

## Build and deploy

```bash
npm run typecheck
npm run build
```

Import the GitHub repository into Vercel as a Next.js project, add the environment variables listed above, and deploy. Set `SESSION_SECRET` and both Supabase variables for a reliable deployment. The in-memory repository is intended for a single local server process.

## Demo walkthrough

[Watch the recorded live walkthrough (WebM)](https://github.com/sidhant8/prewise-request-desk/releases/download/v1.0.0/request-desk-walkthrough.webm).


1. In Creator mode, create a new draft and open its details.
2. Submit the draft for review.
3. Sign out using the sidebar, sign in as Reviewer, then approve the submitted request.
4. Sign out and sign in as Creator and verify the request is approved, with no further actions.
5. Create another draft, cancel it, and demonstrate the AI extractor if configured.
