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
- `PATCH /surplus/:id/cancel` — cancel a reservation (customer).
- `PATCH /surplus/:id/collect` — mark a reservation collected (restaurant owner).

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

The frontend runs on `http://localhost:5173` and proxies `/api` to the backend on `http://localhost:5000`.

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

## Deployment Readiness

### Frontend (Vercel)

- Configuration file: `frontend/vercel.json` (SPA rewrite).
- To deploy:
  1. Push this repository to GitHub.
  2. Import the `frontend` folder as a Vite project on Vercel.
  3. Set the environment variable `VITE_API_URL` to your backend production URL, for example `https://mealbridge-api.onrender.com/api`.
  4. Deploy.

### Backend (Render)

- Configuration file: `render.yaml` (web service).
- To deploy:
  1. Push this repository to GitHub.
  2. Import the root of this repository on Render.
  3. Set the environment variables:
     - `MONGODB_URI` to your MongoDB Atlas connection string.
     - `JWT_SECRET` to a strong secret.
     - `CLIENT_URL` to your Vercel frontend URL.
  4. Deploy.

The backend exposes a health endpoint at `/api/health`.

### MongoDB Atlas

Set `MONGODB_URI` in `.env` to an Atlas connection string:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mealbridge
```

## Known Limitations

- Only one backend test suite exists (health + API integration tests).
- Full UI coverage for owner/admin dashboards is limited.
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

CodeZero activity status: **not investigated**.

Official VS Code setup required for genuine assessment activity:

1. Install the VS Code extension with identifier `frigga.code0`.
2. Sign in only through the official Frigga sign-in flow.
3. Open the MealBridge repository folder in VS Code.
4. Use the supported CodeZero features for repository-aware exploration, review, and history.

No CodeZero activity has been recorded or simulated.

## Git

The project is isolated from the Tomato Live project and uses an independent Git repository. No remote is configured.

---

*This project is isolated from the Tomato Live project and uses independent configuration and databases.*
