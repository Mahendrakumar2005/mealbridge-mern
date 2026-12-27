# MealBridge

**Good Food. Fair Prices. Less Waste.**

MealBridge is a MERN stack web application that connects restaurants with customers through regular ordering and a surplus-food marketplace. Restaurants can publish discounted surplus meals, customers can reserve them, and administrators can manage users, restaurants, orders, listings, and analytics.

## Problem Statement and Solution

**Problem:** Restaurants frequently have unsold food and surplus inventory, leading to unnecessary food waste. At the same time, students, working professionals, and budget-conscious customers need access to affordable meals.

**Solution:** MealBridge gives restaurants a single platform for regular menu ordering and for publishing discounted surplus meals with quantity limits and pickup windows. Customers browse approved restaurants, place orders or reserve surplus meals, and track their status. Owners manage their restaurants, menus, orders, and surplus listings; administrators moderate users and restaurants and view food-rescue analytics.

## Features

- Three roles: Customer, Restaurant Owner, Administrator.
- User registration, login, JWT authentication, and role-based access control.
- Restaurant browsing, search, filters, and details.
- Menu management for restaurant owners.
- Shopping cart and checkout with server-side price calculation.
- Regular order workflow with status transitions.
- Surplus food marketplace with discounts, quantities, pickup windows, allergen info, reservations, cancellation, and collection.
- Admin dashboard for users, restaurants, orders, listings, and analytics.
- Food-rescue analytics that distinguish listed, reserved, and collected meals.
- Authentication rate limiting.
- Request validation with Zod.
- Safe method to provision the first administrator.
- Isolated automated integration tests using `mongodb-memory-server`.

### User Roles

- **Customer:** browse approved, active restaurants and menus; add items to the cart, check out, track and cancel pending orders; reserve, view, and cancel surplus reservations.
- **Restaurant Owner:** create and maintain their own restaurants and menu items; update statuses of orders for their restaurants; publish, pause, and update surplus listings; mark reservations as collected.
- **Administrator:** approve or reject restaurants, suspend or reactivate users, moderate surplus listings, view all orders and reservations, and access platform analytics.

## Tech Stack

- Frontend: React 18, Vite, React Router, Axios, Tailwind CSS, React Context.
- Backend: Node.js, Express, Mongoose, JWT, bcryptjs, Helmet, CORS, express-rate-limit, Zod.
- Database: MongoDB.
- Testing: Jest, Supertest, mongodb-memory-server, React Testing Library, Vitest.

## Architecture

The project is a monorepo with `frontend/` and `backend/` workspaces.

The React application calls the Express API through the Axios client in
`frontend/src/api/axios.js`. It uses `VITE_API_URL` when configured and `/api`
otherwise. The client adds the JWT from browser local storage to authenticated
requests. Express mounts the route modules in `backend/src/app.js`; routes apply
authentication, role checks, and request validators before controllers use
Mongoose models. `backend/src/server.js` connects to MongoDB before listening.
Async controller errors are forwarded to the shared error middleware.

Backend folder structure:

```
backend/
  src/
    config/       # environment and database connection
    models/      # Mongoose models
    controllers/ # request handlers
    routes/      # API route definitions
    middleware/  # auth, role, rate limit, error handling
    services/    # business logic (password hashing, token generation)
    validators/  # Zod schemas
    utils/       # asyncHandler, ApiResponse
    tests/       # backend tests
```

Frontend folder structure:

```
frontend/
  src/
    api/         # axios instance with auth token interceptor
    context/    # auth and cart contexts
    components/ # Navbar, Footer
    pages/      # route pages
```

## Database Schema

Models:

- `User`: name, email (unique), passwordHash, role, contactInfo, status.
- `Restaurant`: owner (ref User), name, description, address, cuisine, operatingHours, images, approvalStatus, active.
- `MenuItem`: restaurant (ref Restaurant), name, description, category, price, availability, image, allergens.
- `Order`: customer (ref User), restaurant (ref Restaurant), items (menuItem snapshots), total, status, statusHistory, cancellationReason.
- `SurplusListing`: restaurant (ref Restaurant), menuItem (ref MenuItem), title, description, originalPrice, discountedPrice, discountPercentage, availableQuantity, reservedQuantity, collectedQuantity, pickupStart, pickupEnd, allergens, status.
- `SurplusReservation`: customer (ref User), restaurant (ref Restaurant), listing (ref SurplusListing), quantity, price, status, pickupInfo.

### Relationships

`User (owner) 1:N Restaurant 1:N MenuItem`. `Restaurant 1:N Order` and `User (customer) 1:N Order`; each order embeds a snapshot of the ordered item names and prices so past orders remain stable if menu prices change. `Restaurant 1:N SurplusListing`, optionally linked to a `MenuItem`, and `SurplusListing 1:N SurplusReservation` with a reference back to the reserving `User` and `Restaurant`. ObjectId references are enforced by Mongoose; there are no foreign-key cascade deletes, so deleting a parent document does not automatically delete child documents.

## API Endpoints

Base URL: `http://localhost:5000/api`

### Auth

- `POST /auth/register` — register with name, email, password, role (`customer` or `owner`; admin cannot self-register).
- `POST /auth/login` — login, returns JWT.

### Users

- `GET /users/me` — get current user profile.
- `PATCH /users/me` — update profile.

### Restaurants

- `GET /restaurants` — list restaurants (search, cuisine filter, pagination).
- `GET /restaurants/:id` — get restaurant details.
- `POST /restaurants` — create restaurant (owner).
- `PATCH /restaurants/:id` — update restaurant (owner or admin).

### Menu

- `GET /menu?restaurantId=:id` — public/customer requests see menus only for approved, active restaurants; owners can see their own menus; admins can see all.
- `GET /menu` — public/customer requests see approved, active restaurant menus; owners see menus belonging to their restaurants; admins see all.
- `POST /menu` — create menu item (owner).
- `PATCH /menu/:id` — update menu item.
- `DELETE /menu/:id` — delete menu item.

### Orders

- `POST /orders` — create an order from items and restaurantId (customer or other authenticated user); restaurant must be approved and active, and prices are recalculated on the server.
- `GET /orders` — list orders (customer sees own; owner sees orders for their restaurants; admin sees all).
- `GET /orders/:id` — get order details.
- `PATCH /orders/:id/status` — update order status (valid transitions only).
- `PATCH /orders/:id/cancel` — cancel a pending order (customer).

### Surplus

- `GET /surplus` — list active surplus listings (supports search, restaurant and status filters).
- `GET /surplus/:id` — get listing details.
- `POST /surplus` — create listing (owner).
- `PATCH /surplus/:id` — update listing.
- `DELETE /surplus/:id` — remove listing.
- `PATCH /surplus/:id/toggle` — pause/activate listing.
- `POST /surplus/reserve` — reserve a listing (customer; compatibility route used by the current frontend).

### Reservations

- `GET /reservations` — list reservations visible to the current user.
- `POST /reservations/reserve` — reserve a surplus meal (customer; canonical reservation route).
- `PATCH /reservations/:id/cancel` — cancel your reservation (or an admin may cancel).
- `PATCH /reservations/:id/collect` — collect a reservation (restaurant owner or admin).

### Admin

- `GET /admin/users` — list users.
- `PATCH /admin/users/:id/status` — suspend/activate user.
- `GET /admin/restaurants` — list restaurants.
- `PATCH /admin/listings/:id/status` — moderate a listing.
- `GET /admin/orders` — list all orders.
- `GET /admin/reservations` — list all surplus reservations.

### Analytics

- `GET /analytics/stats` — platform statistics (administrator only).

### Health

- `GET /api/health` — health check.

## Authentication and Authorization

- On registration or login, `authService.js` signs a JWT containing the user ID; `frontend/src/api/axios.js` attaches it as `Authorization: Bearer <token>` from local storage.
- `backend/src/middleware/auth.js` verifies the JWT, reloads the user from MongoDB, rejects missing or suspended accounts, and attaches the user to `req.user`.
- `backend/src/middleware/role.js` restricts routes by role: analytics is `auth` + `role('admin')`, restaurant/menu/surplus creation is `role('owner')`, and both surplus reservation routes are `auth` + `role('customer')` + shared Zod validation.
- Ownership checks in controllers prevent an owner from editing another owner's restaurant, menu, order status, or surplus listing. Frontend role guards in `frontend/src/App.jsx` only control navigation; the backend middleware and ownership checks are the security boundary.
- The first administrator is provisioned deliberately via `npm run provision:admin --workspace backend` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; self-registration as admin is rejected.

## Validation and Error Handling

- Zod schemas in `backend/src/validators/` validate authentication, order creation, and surplus creation/reservation request bodies. Other update routes use controller checks and Mongoose schema constraints (required fields, enums, minimum values).
- `asyncHandler` forwards rejected async promises to `backend/src/middleware/error.js`. Known client errors return their intended status; Mongoose `CastError` and `ValidationError` are mapped to HTTP 400 (`Invalid request data`) instead of 500.
- Error logging redacts MongoDB URI-shaped strings so connection details are not written to logs.
- Authentication endpoints are rate limited (5 requests per 15 minutes per IP), and Helmet, exact-origin CORS (`CLIENT_URL`), a JSON body size limit, and `ApiResponse` provide consistent HTTP responses.

## Setup

1. Install Node.js (v18 or later).
2. Install MongoDB (local or Atlas).
3. Clone the project and enter its directory:

```powershell
git clone https://github.com/Mahendrakumar2005/mealbridge-mern.git
Set-Location mealbridge-mern
```

4. Install dependencies:

```powershell
npm install
```

5. Create a `.env` file in the root (copy from `.env.example`):

```powershell
Copy-Item .env.example .env
```

6. Start MongoDB (or set `MONGODB_URI`).

For MongoDB Atlas, set `MONGODB_URI` to your Atlas connection string, for example:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mealbridge
```

7. Start the backend:

```powershell
npm run dev:backend
```

8. Start the frontend (in a separate terminal):

```powershell
npm run dev:frontend
```

The frontend runs on `http://localhost:5173` and proxies `/api` to the backend on `http://localhost:5000`. If you run the backend on a different local `PORT` (for example `3000`), set `VITE_API_PROXY_TARGET=http://localhost:3000` before `npm run dev:frontend`.

## Provision the first administrator

Set the following environment variables (e.g., in `.env`):

```
ADMIN_EMAIL=admin@mealbridge.local
ADMIN_PASSWORD=change-me
```

Then run:

```powershell
npm run provision:admin --workspace backend
```

The script creates an admin user only if one does not already exist.

## Running Tests

Backend tests (uses an isolated in-memory MongoDB):

```powershell
npm test --workspace backend
```

Frontend tests (Vitest + React Testing Library). The workspace test script
already includes `--run`, so do not append another `--run`:

```powershell
npm test --workspace frontend
```

Frontend production build:

```powershell
npm run build --workspace frontend
```

## Security Decisions

In addition to the authentication, authorization, validation, and error-handling behavior described above:

- Passwords are hashed with bcryptjs (work factor 10); `passwordHash` is never returned in API responses.
- Order totals are recalculated from current database menu prices on the server, preventing client-side price tampering.
- Authentication endpoints are rate limited (5 requests per 15 minutes per IP) outside of tests; the 429 response is expected security behavior under repeated bad logins.
- `.env` and secret files are ignored by Git; only placeholder names and example values appear in `.env.example`.

## Demo Links and Verification

- GitHub: `https://github.com/Mahendrakumar2005/mealbridge-mern` (branch `master`)
- Frontend (Vercel): `https://mealbridge-frontend.vercel.app`
- Backend (Render): `https://mealbridge-mern.onrender.com`
- Health check: `GET https://mealbridge-mern.onrender.com/api/health` returns `{"success":true,"data":{"status":"ok"}}`.

**Local automated verification (final working tree, 2026-12-27):**

- `npm test --workspace backend` — 2 Jest suites, **21/21 tests passed**.
- `npm test --workspace frontend` — 4 Vitest files, **4/4 tests passed**.
- `npm run build --workspace frontend` — Vite production build passed (110 modules).
- `node --check` over all `backend/src/**/*.js` — **41 files passed**.
- `git diff --check` — passed.

**Live production verification (read-only checks on deployed commit `de102a8`, 2026-12-27):**

- Frontend returned HTTP 200 and backend `/api/health` returned HTTP 200 with `{"success":true,"data":{"status":"ok"}}`.
- The deployed frontend bundle points to the deployed Render API URL (no localhost API URL).
- A 56-check live API/E2E suite passed against the deployed backend, covering health, analytics RBAC, menu visibility by restaurant status, owner isolation, admin moderation, server-calculated order totals and status transitions, canonical surplus reservation cancel/collect and removed aliases, exact-origin CORS, validation/auth errors, and malformed ObjectId handling (400).
- Repeated failed logins returned the expected `429 Too many attempts` rate-limit response with `Retry-After`.
- QA demo records created for browser verification used only `@mealbridge.test` addresses and were removed afterwards; no production settings or environment variables were modified.

The local test results above apply to the final working tree; the live production results apply to the previously deployed commit `de102a8` and will need to be repeated after the final commit is deployed.

## Screenshots

All screenshots below are genuine captures of the deployed MealBridge frontend
at `https://mealbridge-frontend.vercel.app`, taken while browsing with clearly
labeled `@mealbridge.test` demo accounts and demo records. No passwords, tokens,
or personal customer data appear in the images.

### Homepage — branding, navigation, and how MealBridge works

![MealBridge homepage with branding, navigation, and how-it-works steps](docs/screenshots/homepage.png)

### Restaurant listing — search, cuisine filter, and approved restaurants

![Restaurant listing page](docs/screenshots/restaurant-listing.png)

### Restaurant/menu page — restaurant details, menu items, and prices

![Restaurant details and menu items with prices](docs/screenshots/restaurant-menu.png)

### Cart — selected items, quantities, and total

![Shopping cart with selected items and total](docs/screenshots/cart-checkout.png)

### Checkout — order summary and Place Order action

![Checkout summary](docs/screenshots/checkout.png)

### Customer orders — order number, status, and line items

![Customer orders page showing status and items](docs/screenshots/customer-orders.png)

### Surplus marketplace — discounted listing, quantity, pickup window, and reservations

![Surplus marketplace with discount, quantity, and pickup window](docs/screenshots/surplus-marketplace.png)

### Surplus reservation — confirmed reservation after using Reserve 1

![Surplus reservation experience](docs/screenshots/surplus-reservation.png)

### Owner dashboard — restaurant, menu, order, and surplus listing management

![Owner dashboard](docs/screenshots/owner-dashboard.png)

### Admin dashboard — analytics and moderation controls

![Admin dashboard with analytics and moderation](docs/screenshots/admin-dashboard.png)

## Deployment Readiness

### Frontend (Vercel)

- Configuration file: `frontend/vercel.json` (Vite framework, `npm run build`, `dist` output, SPA rewrite).
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Required environment variable: `VITE_API_URL` = your deployed Render backend URL plus `/api` (for example `https://<your-service>.onrender.com/api`).
- Set `CLIENT_URL` on the Render backend to the exact Vercel frontend origin so CORS allows requests.
- To deploy:
  1. Push this repository to GitHub.
  2. Import this repository on Vercel with root directory `frontend`.
  3. Set `VITE_API_URL` and deploy.

### Backend (Render)

- Configuration file: `render.yaml` (blueprint declares web service `mealbridge-api`; the existing Render dashboard service is named `mealbridge-mern`).
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`
- Required environment variables (set in the Render dashboard; never commit secrets):
  - `MONGODB_URI` — MongoDB Atlas connection string for the `mealbridge` database (URL-encode password special characters)
  - `JWT_SECRET` — strong random secret (Render can generate one)
  - `CLIENT_URL` — deployed Vercel frontend URL (comma-separated origins supported)
  - `NODE_ENV` — `production`
- To deploy:
  1. Push this repository to GitHub.
  2. Import the repository on Render and select the existing `mealbridge-mern` web service (or deploy via `render.yaml`, whose blueprint service name is `mealbridge-api`).
  3. Set the environment variables above in the Render dashboard.
  4. Deploy and verify `GET /api/health` returns `{"success":true,"data":{"status":"ok"}}`.

### MongoDB Atlas

Set `MONGODB_URI` in `.env` to an Atlas connection string:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mealbridge
```

## Known Limitations

- Backend tests currently comprise two Jest suites, with most endpoint coverage in the API integration suite.
- Frontend automated coverage is limited to four focused tests (home hero, navigation, auth login persistence, cart add/update/remove); checkout, role dashboards, and full browser workflows are not covered by Vitest tests.
- ESLint is not configured; code-quality checks are syntax checks and the Jest/Vitest suites.
- Surplus reservation creation atomically reserves available quantity and compensates if reservation-record creation fails, but reservation creation, cancellation, and collection are not all wrapped in a database transaction. Concurrent cancellation/collection and partial database failures are not covered by tests.
- Vitest and the frontend build currently emit Vite's CJS Node API deprecation warning; the checks complete successfully.
- No Socket.IO, Cloudinary, email notifications, reviews, ratings, or coupon management.
- Zod validation is applied to authentication, order creation, and surplus creation/reservation bodies. Several update endpoints use controller/model validation instead.
- The live production checks and screenshots documented above were run against deployed commit `de102a8` with temporary `@mealbridge.test` demo data; they are not a claim that every later local change was re-verified live before the final push.

## Future Scope

- Socket.IO real-time order updates.
- Restaurant ratings and reviews.
- Email notifications.
- Cloudinary image uploads.
- Coupon management.
- Full transactional inventory management for surplus reservations.

## AI Development Experience with CodeZero

CodeZero work item `6b3064bd1e966c2ba1d857c5` (plan at `~/.code0/plans/mealbridge-p0-p1-p2-remediation.md`; checked-in task note at `.code0/tasks/6b3064bd1e966c2ba1d857c5.md`, 4/4 subtasks checked) records the analytics, menu-visibility, surplus-route, and verification work. Its changes were committed on the `code0/c-users-mahen-code0-plans-mealbridge-p0-p1-p2-remediation` branch (`b3d3611`, merged to `master` as `3f49790`), with VS Code plan-guard write entries for the affected files. This is local repository/task evidence, not Frigga portal telemetry or proof of portal sign-in.

| # | Development task | What Code0 assisted with | What was independently reviewed or verified | Final outcome |
| --- | --- | --- | --- | --- |
| 1 | Architecture and request-flow walkthrough | Code0 traced the local React pages, Axios client, Express routes, middleware, controllers, Mongoose models, and database connection. The repository index was not connected, so this was a local source review rather than indexed search. | Followed `frontend/src/App.jsx` and `frontend/src/api/axios.js` into `backend/src/app.js`, `backend/src/server.js`, route guards, controllers, models, and `backend/src/config/db.js`; summarized the flow in the Architecture and API Endpoints sections of this README. | Request flow and folder structure documented from the actual source. |
| 2 | Protect analytics statistics | Code0 added `auth` and `role('admin')` to `backend/src/routes/analyticsRoutes.js` and added anonymous, customer, owner, and admin cases to `backend/src/tests/api.test.js` (`3f49790`). | Reviewed the route middleware and test assertions; reran Jest and confirmed 401 (anonymous), 403 (customer and owner), and 200 with six stat keys (admin). | `/api/analytics/stats` is restricted to administrators. |
| 3 | Enforce menu visibility by restaurant status and role | Code0 changed `backend/src/routes/menuRoutes.js` and `backend/src/controllers/menuController.js` to use optional auth and status/owner-aware queries, with role-specific API tests (`3f49790`). A subsequent source review also found that direct `POST /api/orders` did not check restaurant approval/active status, so that guard and its regression test were added in `orderController.js`. | Reviewed public/customer 404 behavior for pending and inactive restaurants, owner isolation (403 for another owner's restaurant), and admin visibility; reran the backend suite including the new pending/inactive order test. | Public menus and direct orders only use approved, active restaurants; owners and admins retain their scoped views. |
| 4 | Clean up surplus routes and tighten reservation authorization | Code0 removed the duplicate `/api/surplus/:id/cancel` and `/collect` aliases from `backend/src/routes/surplusRoutes.js` and added canonical-route and 404 alias tests (`3f49790`). A subsequent review restricted both reserve routes to `role('customer')` and applied the shared `surplusReserveSchema` to the canonical `POST /api/reservations/reserve` route. | Inspected `surplusRoutes.js`, `reservationRoutes.js`, and `surplusValidator.js`; reviewed tests covering canonical cancel/collect, 404 for removed aliases, owner denial on both reserve routes, and 400 for malformed canonical input; live production checks also confirmed the removed aliases return 404. | Reservation creation is customer-only with shared Zod validation; cancellation/collection use `/api/reservations/:id/cancel` and `/collect`. |
| 5 | Final verification and documentation | Code0 recorded the four checked subtasks and local verification (21/21 backend, 2/2 frontend, frontend build, 41 syntax checks, `git diff --check`), and identified the duplicated `--run` in the frontend test command. | Reran every listed command on the final working tree, corrected the documented frontend command to `npm test --workspace frontend`, checked deployment status read-only, captured genuine application screenshots, and refreshed this README. Documented remaining limitations honestly. | All local checks pass; screenshots and live read-only checks are recorded separately above without overstating coverage. |

These five activities are Code0-assisted work backed by reproducible code, commits, task records, and tests; they are not a claim that every implementation decision was written independently by the candidate, nor proof of activity recorded by Frigga's portal. Before an interview, open the referenced files and rerun the listed commands so you can explain each change yourself.

CodeZero setup reference:

1. Install the VS Code extension with identifier `frigga.code0`.
2. Sign in only through the official Frigga sign-in flow.
3. Open the MealBridge repository folder in VS Code.
4. Use the supported CodeZero features for repository-aware exploration, review, and history.

## Git

The project uses its own Git repository: `https://github.com/Mahendrakumar2005/mealbridge-mern` (branch `master`).
