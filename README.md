# MealBridge

**Good Food. Fair Prices. Less Waste.**

MealBridge is a MERN stack web application that connects restaurants with customers through regular ordering and a surplus-food marketplace. Restaurants can publish discounted surplus meals, customers can reserve them, and administrators can manage users, restaurants, orders, listings, and analytics.

## Problem Statement

Restaurants frequently have unsold food and surplus inventory, leading to unnecessary food waste. At the same time, students, working professionals, and budget-conscious customers need access to affordable meals. MealBridge solves this by providing a platform where restaurants can sell surplus meals at a discount and customers can reserve them for pickup, while also supporting regular restaurant ordering.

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

## Tech Stack

- Frontend: React 18, Vite, React Router, Axios, Tailwind CSS, React Context.
- Backend: Node.js, Express, Mongoose, JWT, bcryptjs, Helmet, CORS, express-rate-limit, Zod.
- Database: MongoDB.
- Testing: Jest, Supertest, mongodb-memory-server, React Testing Library, Vitest.

## Architecture

The project is a monorepo with `frontend/` and `backend/` workspaces.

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

- `GET /menu?restaurantId=:id` — list menu items for a restaurant.
- `POST /menu` — create menu item (owner).
- `PATCH /menu/:id` — update menu item.
- `DELETE /menu/:id` — delete menu item.

### Orders

- `POST /orders` — create order from items and restaurantId.
- `GET /orders` — list orders (customer sees own; owner sees orders for their restaurants; admin sees all).
- `GET /orders/:id` — get order details.
- `PATCH /orders/:id/status` — update order status (valid transitions only).
- `PATCH /orders/:id/cancel` — cancel a pending order (customer).

### Surplus

- `GET /surplus` — list surplus listings (search, restaurant filter).
- `GET /surplus/:id` — get listing details.
- `POST /surplus` — create listing (owner).
- `PATCH /surplus/:id` — update listing.
- `DELETE /surplus/:id` — remove listing.
- `PATCH /surplus/:id/toggle` — pause/activate listing.
- `POST /surplus/reserve` — reserve a listing (customer).

### Reservations

- `GET /reservations` — list reservations visible to the current user.
- `POST /reservations/reserve` — reserve a surplus meal.
- `PATCH /reservations/:id/cancel` — cancel a reservation.
- `PATCH /reservations/:id/collect` — collect a reservation.

### Admin

- `GET /admin/users` — list users.
- `PATCH /admin/users/:id/status` — suspend/activate user.
- `GET /admin/restaurants` — list restaurants.
- `PATCH /admin/listings/:id/status` — moderate a listing.
- `GET /admin/orders` — list all orders.
- `GET /admin/reservations` — list all surplus reservations.

### Analytics

- `GET /analytics/stats` — platform statistics.

### Health

- `GET /api/health` — health check.

## Setup

1. Install Node.js (v18 or later).
2. Install MongoDB (local or Atlas).
3. Clone or copy the project to `C:\Users\mahen\Projects\mealbridge`.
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

Frontend tests (Vitest + React Testing Library):

```powershell
npm test --workspace frontend -- --run
```

Frontend production build:

```powershell
npm run build --workspace frontend
```

## Security Decisions

- Passwords are hashed with bcryptjs.
- JWT authentication is used for protected routes.
- Role-based authorization middleware protects admin and owner routes.
- Ownership checks prevent users from modifying other restaurants, menu items, orders, or surplus listings.
- Server-side price calculation prevents client-side price tampering.
- Zod validates request bodies for auth, order, and surplus creation/reservation.
- Authentication endpoints are rate limited (5 requests per 15 minutes per IP) outside of tests.
- Helmet, CORS restrictions, JSON body size limit, and centralized error handling are used.
- `.env` and secret files are ignored by Git.

## Live Deployment (Verified)

- GitHub: `https://github.com/Mahendrakumar2005/mealbridge-mern` (branch `master`)
- Frontend (Vercel): `https://mealbridge-frontend.vercel.app`
- Backend (Render): `https://mealbridge-mern.onrender.com`
- Health endpoint: `GET https://mealbridge-mern.onrender.com/api/health` returns `{"success":true,"data":{"status":"ok"}}`
- CORS: Render `CLIENT_URL` is set to the exact Vercel origin; `Access-Control-Allow-Origin: https://mealbridge-frontend.vercel.app` is returned.
- Frontend `VITE_API_URL`: `https://mealbridge-mern.onrender.com/api` (embedded in the deployed production bundle).
- Automated test results: 20/20 backend Jest tests, 2/2 frontend Vitest tests, frontend production build passed.
- Live production API QA verifies health, analytics RBAC, menu visibility by restaurant status and role, owner isolation, admin visibility and moderation, canonical surplus reservation cancellation/collection, removed alias 404s, CORS origin enforcement, order workflow and status transitions, and safe validation/authentication/authorization error handling.
- Live browser QA on the Vercel frontend: registration, login, auth persistence, restaurant/menu browsing, cart and checkout, order creation and cancellation, surplus reservation and cancellation, role-based route protection, owner dashboard, and admin dashboard (with listing moderation) passed with zero console errors on clean loads.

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

- Configuration file: `render.yaml` (web service).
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
  2. Import the repository on Render and select the `mealbridge-mern` web service (or deploy via `render.yaml`).
  3. Set the environment variables above in the Render dashboard.
  4. Deploy and verify `GET /api/health` returns `{"success":true,"data":{"status":"ok"}}`.

### MongoDB Atlas

Set `MONGODB_URI` in `.env` to an Atlas connection string:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mealbridge
```

## Known Limitations

- Only one backend test suite exists (health + API integration tests).
- Automated UI test coverage for owner/admin dashboards is limited (verified manually in the live browser).
- Surplus reservation concurrency protection is basic (atomic update, but no transaction test).
- No Socket.IO, Cloudinary, email notifications, reviews, ratings, or coupon management.
- Manual input validation is used for some endpoints in addition to Zod.

## Future Scope

- Socket.IO real-time order updates.
- Restaurant ratings and reviews.
- Email notifications.
- Cloudinary image uploads.
- Coupon management.
- Full transactional inventory management for surplus reservations.

## CodeZero

A CodeZero task note is present in the working tree at
`.code0/tasks/6b3064bd1e966c2ba1d857c5.md` (plan `6b3064bd1e966c2ba1d857c5`)
with four remediation subtasks checked, corresponding to commit `3f49790`
(analytics admin-only authorization, menu visibility, surplus route cleanup,
and verification). Sign-in/activity recording on the Frigga assessment portal
is outside this repository and is not claimed here.

Official VS Code setup required for genuine assessment activity:

1. Install the VS Code extension with identifier `frigga.code0`.
2. Sign in only through the official Frigga sign-in flow.
3. Open the MealBridge repository folder in VS Code.
4. Use the supported CodeZero features for repository-aware exploration, review, and history.

## Git

The project uses its own Git repository: `https://github.com/Mahendrakumar2005/mealbridge-mern` (branch `master`).
