# Grant Management Portal — Project Plan

> **Methodology**: Agile (User Story driven)
> **Roles**: ADMIN · GRANTOR · GRANTEE

---

## Epic 1: User Authentication

### User Story 1.1
**As a new user, I want to register with my email and password so that I can access the platform.**

**Acceptance Criteria:**
- ✓ A `POST /api/auth/register` endpoint accepts `{ name, email, password }`.
- ✓ The endpoint returns `201` with `{ id, name, email }` on success (password hash never returned).
- ✓ Attempting to register with an already-used email returns `409 Conflict`.
- ✓ The new user is automatically assigned the `GRANTEE` role.
- ✓ Missing required fields return `400 Bad Request`.

---

### User Story 1.2
**As a registered user, I want to log in with my email and password so that I receive a JWT to access protected endpoints.**

**Acceptance Criteria:**
- ✓ A `POST /api/auth/login` endpoint accepts `{ email, password }`.
- ✓ On success, returns `200` with `{ accessToken }`.
- ✓ The decoded JWT payload contains `userId` and `roles[]`.
- ✓ Invalid credentials return `401 Unauthorized`.
- ✓ Missing fields return `400 Bad Request`.

---

### User Story 1.3
**As a user, I want to sign in with my Google account so that I don't need to create a separate password.**

**Acceptance Criteria:**
- ✓ `GET /api/auth/google` redirects to the Google consent screen (initiating OAuth 2.0 Authorization Code flow).
- ✓ `GET /api/auth/google/callback` exchanges the authorization code for an access token server-side.
- ✓ If the email is new, a user account is created in the database with the `GRANTEE` role.
- ✓ If the email already exists (local account), the OAuth provider is linked to the existing account.
- ✓ A JWT is issued and returned in the response body.

---

## Epic 2: Role-Based Access Control (RBAC)

### User Story 2.1
**As an ADMIN, I want to assign roles to users so that they gain the appropriate permissions.**

**Acceptance Criteria:**
- ✓ `POST /api/users/:userId/roles` with body `{ roleName }` assigns the role.
- ✓ Only users with the `ADMIN` role can call this endpoint (non-ADMINs receive `403`).
- ✓ Unauthenticated requests receive `401`.
- ✓ A request with a non-existent `roleName` returns `400`.
- ✓ The response includes the updated user object with all current roles.

---

### User Story 2.2
**As any authenticated user, I want protected endpoints to reject my request if I lack the required role, so that the system enforces proper security boundaries.**

**Acceptance Criteria:**
- ✓ Any request without a JWT to a protected endpoint returns `401 Unauthorized`.
- ✓ A `GRANTEE` calling `POST /api/grants` (GRANTOR-only) receives `403 Forbidden`.
- ✓ A `GRANTOR` calling `POST /api/grants/:id/apply` (GRANTEE-only) receives `403 Forbidden`.
- ✓ The JWT payload is validated on every request (signature, expiry).

---

## Epic 3: Grant Management

### User Story 3.1
**As a GRANTOR, I want to create, update, and delete my own grants so that I can manage funding opportunities.**

**Acceptance Criteria:**
- ✓ `POST /api/grants` (GRANTOR) creates a grant and auto-assigns the calling user as `grantor_id`.
- ✓ The response returns `201` with the created grant object.
- ✓ `PUT /api/grants/:id` (GRANTOR) updates the grant; only the owner may do so.
- ✓ A different GRANTOR attempting to update another's grant receives `403`.
- ✓ `DELETE /api/grants/:id` can be called by the owning GRANTOR or any ADMIN.
- ✓ Non-existent grant id returns `404`.

---

### User Story 3.2
**As a GRANTEE, I want to browse all available grants so that I can find funding opportunities to apply for.**

**Acceptance Criteria:**
- ✓ `GET /api/grants` returns `200` with an array of grant objects (accessible to any authenticated user).
- ✓ Each grant object includes the grantor's name and email.
- ✓ `GET /api/grants/:id` returns a single grant or `404` if not found.
- ✓ Unauthenticated requests return `401`.

---

## Epic 4: Application Submission & Review

### User Story 4.1
**As a GRANTEE, I want to submit a proposal for a grant so that I can apply for funding.**

**Acceptance Criteria:**
- ✓ `POST /api/grants/:grantId/apply` (GRANTEE) with body `{ proposal }` creates an application.
- ✓ Returns `201` with the application object (status: `submitted`).
- ✓ A GRANTEE who applies to the same grant twice receives `409 Conflict`.
- ✓ Missing `proposal` field returns `400 Bad Request`.
- ✓ Applying to a non-existent grant returns `404`.

---

### User Story 4.2
**As a GRANTOR, I want to view and review applications for my grants so that I can make funding decisions.**

**Acceptance Criteria:**
- ✓ `GET /api/grants/:id/applications` returns all applications for a grant (GRANTOR owner only).
- ✓ A different GRANTOR requesting the same endpoint receives `403`.
- ✓ `GET /api/applications/:appId` is accessible by the submitting GRANTEE, the owning GRANTOR, or an ADMIN.
- ✓ `PATCH /api/applications/:appId/status` allows the owning GRANTOR to update the status to `under_review`, `approved`, or `rejected`.
- ✓ Unauthorised status updates receive `403`.

---

## Technical Epics

### Epic 5: Infrastructure & Containerisation

**Acceptance Criteria:**
- ✓ `docker-compose up --build` starts all three services (app, db, cache) within 3 minutes.
- ✓ All services have health checks configured.
- ✓ The `app` service waits for `db` (healthy) and `cache` (healthy) before starting.
- ✓ PostgreSQL data is persisted via a named Docker volume.
- ✓ `.env.example` documents all required environment variables.

---

### Epic 6: Testing & Quality

**Acceptance Criteria:**
- ✓ Unit tests cover auth service, RBAC middleware, and grant service logic.
- ✓ Integration tests cover all API endpoints (success, error, and security cases).
- ✓ `npm run test:coverage` generates a coverage report.
- ✓ Statement coverage is ≥ 70%.
