# FixPulse BD — Frontend

React 19 + TypeScript + Vite frontend for FixPulse BD. It has screens for all four roles (customer, technician, pickup/delivery staff, admin) and covers the full 7-step repair lifecycle from the backend handbook.

## Run it

```bash
npm install
cp .env.example .env     # mock API is on by default
npm run dev              # http://localhost:5173
```

Other scripts: `npm run build`, `npm run typecheck`, `npm run preview`.

### Demo accounts (mock mode)

The login page has one-click buttons for these accounts:

| Role | Email | Password |
|---|---|---|
| Customer | rina@example.com | Rina@12345 |
| Technician | tech@fixpulse.com | Tech@12345 |
| Pickup & delivery staff | staff@fixpulse.com | Staff@12345 |
| Admin | admin@fixpulse.com | Admin@12345 |

**Reset demo data** in the sidebar puts everything back to the starting state. Use it before a presentation.

**Suggested demo order:**

1. Customer approves the Dell laptop estimate.
2. Technician starts the repair, adds a note and completes it.
3. Admin assigns delivery.
4. Staff records the payment and confirms delivery.
5. Customer leaves a review.

## Mock API vs real backend

All screens call the typed functions in `src/lib/api/services.ts`. There is one function for each of the 39 endpoints in Chapter 7 of the backend handbook.

- `VITE_USE_MOCK=true` answers requests in the browser (`src/mock/`). The mock uses the same URLs, roles, ownership rules, state machine, status codes and JSON shapes as the handbook. It also enforces the approval gate and the "invoice must be paid before delivery" rule.
- `VITE_USE_MOCK=false` sends the same requests to `VITE_API_URL` (default `http://localhost:5000/api/v1`) with `Authorization: Bearer <token>`.

To switch to the real backend, set `VITE_USE_MOCK=false` in `.env` and restart `npm run dev`. The backend's `CORS_ORIGIN` must include `http://localhost:5173`.

### What the backend needs to match

- **Response shape:** `{ success, message, data, meta? }` on success and `{ success: false, message, details? }` on errors. Validation errors put `details: [{ field, message }]` under the form fields.
- **Pagination:** `meta.totalPages`. The repo's `sendResponse` currently names it `totalPage`. The frontend accepts both names, but you should agree on one.
- **`GET /bookings/:id`:** should include `category`, `customer`, `technician`, `images`, `pickup` (+`staff`), `diagnosis`, `repair` (+`updates`), `invoice`, `delivery` (+`staff`), `review` and `history` (+`changedBy { name, role }`).
- **List endpoints:**
  - `GET /bookings` items should include `category`, `customer { name, phone }` and `technician`.
  - `GET /pickups`, `GET /deliveries`, `GET /invoices` and `GET /reviews` items should include a nested `booking` (trackingCode, brand, model, status, pickupAddress, preferredPickupDate, category, customer).
- **Admin dropdowns:** `GET /users?role=STAFF&isActive=true&limit=100` feeds the "assign staff/technician" dropdowns.

### Known backend bugs (repo as of Dec 2026)

1. `auth.middleware.ts` never calls `next()` after a valid token, so every protected route hangs.
2. `validate.middleware.ts` never calls `next()` on success, and calls `next()` without the error on failure. Register and login therefore hang, and validation errors are lost. The handbook's version (Chapter 6.1) is correct.

## Not built yet

These show as "Coming soon" in the UI so the screens match the proposal:

- Jitsi video consultation, on the estimate screen
- SSLCommerz online payment, on the invoice card
- AI repair assistant (RAG + Gemini), on its own page

## Structure

```
src/
  lib/api/        client (axios + token), services (all endpoints), types (from schema.prisma)
  mock/           in-browser mock backend: store, business rules, routes, seed data
  components/     UI kit, lifecycle trace, repair ticket, booking actions per role
  pages/          public, customer, technician, staff, admin, shared (booking detail, invoices, profile)
  layouts/        app shell with role-based sidebar
```

## Deploy (Vercel)

Import the `Frontend` folder as a Vite project and set the environment variables. `vercel.json` already rewrites every route to `index.html`, so page refreshes work.
