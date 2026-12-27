# MealBridge Interview Guide

Use this guide to explain the code that is in the repository. The sample
answers are starting points: be ready to open the referenced files and show the
behavior. Local automated tests, read-only live checks, and genuine application
screenshots were verified on 2026-12-27; production checks were performed
against deployed commit `de102a8`, so repeat them after a new deployment before
claiming them for a later commit.

## 1. Problem, solution, why MERN, and architecture

**What problem does MealBridge solve?** Restaurants often throw away unsold food
while budget-conscious customers look for affordable meals. MealBridge connects
both sides: customers can order from restaurant menus or reserve discounted
surplus meals for pickup, while owners manage listings and admins moderate the
platform and view food-rescue statistics.

**Why MERN?** One language (JavaScript) across the browser and server, JSON
from React through Express into MongoDB, flexible document schemas for
restaurants/menus/orders/listings, and straightforward hosting with Vercel
(React), Render (Node/Express), and MongoDB Atlas. It is a practical fit for a
small full-stack production app without splitting into multiple languages.

**Simple explanation of MERN:** MongoDB stores application records, Express
defines the HTTP API, Node.js runs the backend, and React renders the browser
interface.

**MealBridge example:** The repository has `frontend/` and `backend/`
workspaces. React is bootstrapped from `frontend/src/main.jsx`; the API is
assembled in `backend/src/app.js`, and `backend/src/server.js` connects to
MongoDB before starting the Express listener. Axios in
`frontend/src/api/axios.js` calls the Express routes; routes run auth, role, and
Zod validation middleware before controllers call Mongoose models.

**Likely question:** How do the four parts of MERN work together?

**Easy answer:** "React shows the MealBridge screens and calls the Express API.
The Node.js server runs the route and business logic, Mongoose reads or writes
MongoDB documents, and the API returns JSON for React to render."

## 2. Frontend-to-backend communication

**Simple explanation:** The browser sends HTTP requests to API endpoints and
uses the JSON response to update the page.

**MealBridge example:** `frontend/src/api/axios.js` configures the Axios base
URL from `VITE_API_URL` or `/api`. Its request interceptor adds the JWT bearer
token from local storage. `frontend/src/pages/Checkout.jsx` posts a restaurant
and menu-item IDs to `/orders`.

**Likely question:** How does the frontend know where the API is?

**Easy answer:** "The Axios client reads `VITE_API_URL` in a deployed build. In
local development it defaults to `/api`, and Vite proxies that path to the
backend configured by `VITE_API_PROXY_TARGET`."

## 3. Express routes, controllers, and middleware

**Simple explanation:** A route maps an HTTP method and path to middleware and
a controller. Middleware can authenticate, authorize, validate, or handle
errors before or after the controller.

**MealBridge example:** `backend/src/routes/analyticsRoutes.js` puts `auth`
and `role('admin')` before `analyticsController.getStats`. The controller
queries models and `ApiResponse` returns the JSON response.

**Likely question:** Why separate routes from controllers?

**Easy answer:** "The route file describes how a request is guarded and
dispatched. The controller handles the use case. That keeps endpoint setup
easier to scan and keeps route authorization visible."

## 4. MongoDB and Mongoose models

**Simple explanation:** MongoDB stores documents in collections. Mongoose
schemas define document fields, validation, and references used by the
application.

**MealBridge example:** `User`, `Restaurant`, `MenuItem`, `Order`,
`SurplusListing`, and `SurplusReservation` are defined in
`backend/src/models/`. Restaurants reference owners; menu items reference a
restaurant; orders and reservations reference their customer and restaurant.
Order line items also store name and price snapshots.

**Likely question:** Why use Mongoose instead of sending arbitrary objects to
MongoDB?

**Easy answer:** "Mongoose gives the app a schema for required fields, enums,
minimum values, and references. For example, an order status is constrained to
the statuses declared in `Order.js`."

## 5. JWT authentication

**Simple explanation:** After login, the server signs a token. The client sends
it with later requests, and middleware verifies it.

**MealBridge example:** `backend/src/services/authService.js` signs a JWT
containing the user's ID. `backend/src/middleware/auth.js` verifies the token,
loads the user from MongoDB, and rejects missing or suspended users.

**Likely question:** What happens on a protected request?

**Easy answer:** "The frontend sends `Authorization: Bearer <token>`. The auth
middleware verifies the signature, reloads the user, checks that the account
is active, and attaches that user to the request."

## 6. Role-based access control and ownership

**Simple explanation:** Authentication answers who made a request;
authorization answers whether that user may perform the action.

**MealBridge example:** `backend/src/middleware/role.js` checks roles.
Analytics requires an authenticated administrator. Controllers also compare a
restaurant's owner ID with the authenticated user's ID before allowing
owner-specific changes. `frontend/src/App.jsx` hides protected pages by role,
but backend checks are the security boundary.

**Likely question:** Is hiding the admin page in React enough to secure it?

**Easy answer:** "No. Client-side route guards improve navigation, but a user
can call the API directly. The backend enforces the admin role on
`/api/analytics/stats` and the other protected admin routes."

## 7. Password hashing

**Simple explanation:** The application stores a one-way password hash, not
the original password. Login compares a submitted password with the stored
hash.

**MealBridge example:** `authService.js` uses bcryptjs with a work factor of
10 for hashing and `bcrypt.compare` for login. The `User` model stores
`passwordHash`; responses select or return user fields without exposing it.

**Likely question:** Why not encrypt passwords so they can be decrypted?

**Easy answer:** "The server does not need to recover a password. A one-way
hash lets it verify a login without storing a reversible password."

## 8. Regular order workflow

**Simple explanation:** A customer submits item IDs and quantities. The server
checks the restaurant and menu items, calculates the price, stores an order,
and allows only valid status changes.

**MealBridge example:** `orderController.createOrder` verifies the restaurant
is approved and active, confirms every menu item belongs to it and is
available, aggregates duplicate item IDs, and calculates the total from
database prices. `updateOrderStatus` permits transitions such as
`pending -> accepted -> preparing -> ready -> completed`; customers can
cancel pending orders.

**Likely question:** How do you prevent a client from changing the price?

**Easy answer:** "The client sends menu-item IDs and quantities, not a trusted
total. The backend loads current menu prices and computes the total before it
creates the order."

## 9. Surplus listing and reservation workflow

**Simple explanation:** An owner creates a discounted listing with quantity
and pickup times. A customer reserves units; the reservation can be cancelled
or marked collected.

**MealBridge example:** `surplusController.createSurplusListing` validates
prices, discount, quantity, and pickup ordering. Reservation creation uses a
conditional atomic update so concurrent requests cannot reserve more than
available, then creates a `SurplusReservation`. Both reservation-create routes
require the customer role and validate the request body. Cancellation releases
reserved quantity; collection transfers it to collected quantity.

**Likely question:** How is overselling prevented?

**Easy answer:** "The reservation update checks remaining quantity and
increments `reservedQuantity` atomically in MongoDB. If reservation-record
creation fails, the controller attempts to reverse that increment."

**Limitation to know:** Reservation creation's inventory update and
reservation-document creation are separate operations. Cancellation and
collection also update two documents without a transaction, so partial
failures and concurrent cancellation/collection need stronger transactional
handling and tests.

## 10. Validation and centralized error handling

**Simple explanation:** Validation rejects malformed data early. Expected
validation errors return client errors, and unexpected async errors are sent
to shared error middleware.

**MealBridge example:** Zod schemas validate auth, order creation, and surplus
create/reserve request bodies. Some other endpoints validate in controllers
or through Mongoose. `asyncHandler` forwards rejected promises to
`middleware/error.js`, which maps Mongoose cast/validation errors to HTTP 400
and redacts MongoDB URI-shaped strings from logged messages.

**Likely question:** What happens if a route receives a malformed MongoDB ID?

**Easy answer:** "Mongoose can throw a `CastError`. The shared error handler
maps that to a 400 response with `Invalid request data`, and the API test
checks that the malformed order ID does not become a 500."

## 11. Testing and debugging

**Simple explanation:** Backend tests make HTTP requests against the Express
app and verify status codes and JSON. Frontend tests render React components
and assert visible behavior.

**MealBridge example:** Backend Jest tests use Supertest and an isolated
`mongodb-memory-server`. Current coverage includes analytics roles, menu
visibility, order transitions, surplus reservation/cancellation/collection,
removed aliases, and malformed IDs. Frontend Vitest currently has two smoke
tests: the home hero and logged-out navigation.

**Likely question:** How do you know the analytics restriction works?

**Easy answer:** "The integration test sends requests as anonymous, customer,
owner, and admin users. It expects 401 for anonymous, 403 for customer and
owner, and 200 for admin."

**Current local commands:** `npm test --workspace backend`,
`npm test --workspace frontend`, and `npm run build --workspace frontend`.
The frontend test script already contains `--run`; appending another
`-- --run` passes the option twice.

## 12. Render and Vercel deployment

**Simple explanation:** Vercel serves the built React single-page application.
Render runs the Node/Express backend and checks a health endpoint. The backend
connects to MongoDB using environment configuration.

**MealBridge example:** `frontend/vercel.json` specifies Vite, the build
command (`npm run build`), `dist`, and an SPA rewrite. `render.yaml` declares
the `mealbridge-api` web service blueprint with backend root (`./backend`),
`npm install`, `npm start`, the `/api/health` check, and environment-variable
names (the existing Render dashboard service is named `mealbridge-mern`).
`.env.example` documents local development placeholders. MongoDB Atlas hosts
the database; `backend/src/config/env.js` loads root `.env`, and
`backend/src/config/db.js` connects Mongoose before the server listens.

**Likely question:** What must be configured for the frontend to call the
deployed backend?

**Easy answer:** "Set `VITE_API_URL` to the deployed backend base URL plus
`/api` at Vercel build time, and set `CLIENT_URL` on Render to the exact
Vercel frontend origin so CORS allows browser requests. Secrets stay in the
hosting dashboards, never in the repository." Read-only checks on the deployed
frontend, `/api/health`, exact-origin CORS, and frontend-to-backend
connectivity were performed on 2026-12-27; no production settings were changed.

## 13. Important fixes and verification

**Simple explanation:** A good fix has a clear failure mode, a small change,
and a test that would fail before the change.

**MealBridge examples:**

- Analytics was exposed without admin middleware; it now uses `auth` and
  `role('admin')`, with four role cases in an integration test.
- Menu reads now distinguish public/customer, owner, and admin views and hide
  pending or inactive restaurants from public users.
- Duplicate surplus reservation cancel/collect aliases were removed; the
  `/api/reservations/:id/cancel` and `/collect` routes remain and tests assert
  the removed aliases return 404.
- Reservation creation now requires the customer role on both routes, and the
  canonical route uses the same Zod schema as the compatibility route.
- Mongoose malformed-ID errors return 400 rather than 500, covered by an API
  test.
- A direct order request now also rejects a restaurant that is not approved
  and active; the API test covers pending, inactive, and available states.

**Likely question:** What evidence do you have that these fixes work?

**Easy answer:** "I can show the controller or route guard and the
corresponding Supertest case. I ran the backend (21/21) and frontend (2/2)
suites and the frontend build locally, and I checked the deployed application
read-only with live API/browser requests and screenshots against deployed
commit `de102a8`."

## 14. CodeZero activities and learning

**Simple explanation:** CodeZero helped organize and implement a set of
repository changes and local checks; the code, commits, task records, and test
assertions are the evidence to discuss. AI assistance does not replace
understanding your own code.

**MealBridge example:** Work item `6b3064bd1e966c2ba1d857c5` (plan in
`~/.code0/plans/`, checked-in task note
`.code0/tasks/6b3064bd1e966c2ba1d857c5.md`, merged as `3f49790`) covers five
documented activities: (1) a local architecture/request-flow walkthrough,
(2) admin-only analytics authorization, (3) status/role-aware menu visibility,
(4) surplus cancel/collect alias cleanup, and (5) final local verification.
Subsequent source review also added the approved/active restaurant check on
direct orders, customer-only role plus shared Zod validation on both surplus
reserve routes, and the malformed-ObjectId 400 fix. The README "AI Development
Experience with CodeZero" table gives the task, assistance, independent review,
and outcome for each activity. The repository was not connected to CodeZero's
indexed repository view, so the architecture walkthrough used local files.

**Likely question:** How did you use AI without trusting it blindly?

**Easy answer:** "CodeZero helped trace the code and implement focused changes.
I checked the route middleware and controller behavior against the tests,
reran the commands locally, verified the running application in the browser,
and kept the known limitations in the README. I can walk through each change
in the source and explain why the tests expect specific status codes."

**Preparation reminder:** The test output and task record are reproducible
evidence, not proof of personal portal activity, and they do not mean every
implementation decision was written independently. Before an interview, rerun
the commands and make sure you can explain each test and code path yourself.

## 15. Restaurant browsing, menu management, cart, and checkout

**Restaurant browsing:** `frontend/src/pages/Restaurants.jsx` calls
`GET /api/restaurants` with optional search and cuisine query parameters.
`restaurantController` filters public listings to approved, active restaurants;
`frontend/src/pages/RestaurantDetails.jsx` shows one restaurant and its menu.

**Menu visibility and management:** Owners create, update, and delete menu
items through `/api/menu` with ownership checks.
`backend/src/routes/menuRoutes.js` uses optional authentication on GET so
`menuController` can apply three views: public/customer sees only approved and
active restaurants (404 otherwise), owners see their own restaurants including
pending/inactive ones (403 for another owner's), and admins see all.

**Cart and checkout:** `frontend/src/context/CartContext.jsx` keeps the cart in
React state (menu item ID, name, unit price, quantity). The Cart page shows
quantities and a client-side total; Checkout posts `restaurantId` and item IDs
with quantities to `POST /api/orders`. `orderController.createOrder` validates
that the restaurant is approved and active, confirms each menu item belongs to
that restaurant and is available, aggregates duplicate IDs, and recomputes the
total from database prices before saving the order.

**Likely question:** Why is the cart only in React state, and is that safe?

**Easy answer:** "The cart is temporary browser state; prices are not trusted
from it. The real total is calculated on the server from the current menu
prices when the order is created, so refreshing the page clears the cart but
cannot change the charged amount."

## 16. Quick practice Q&A for a fresher

1. **What does `asyncHandler` do?** It wraps async Express controllers so a
   rejected promise is forwarded to the central error middleware instead of
   hanging or crashing the process.
2. **Where is the JWT stored and checked?** On login, the server signs it in
   `authService.js`; the browser stores it in local storage, Axios adds
   `Authorization: Bearer <token>`, and `middleware/auth.js` verifies it and
   reloads the active user on every protected request.
3. **How are passwords protected?** bcryptjs hashes them with a salt and work
   factor 10; login compares with `bcrypt.compare`, and `passwordHash` is
   excluded from responses.
4. **What happens if a customer tries to call `/api/analytics/stats`?** The
   `auth` + `role('admin')` middleware returns `403 Forbidden`; anonymous
   requests get `401 Unauthorized`.
5. **Can an owner reserve surplus food?** No. Both reserve routes use
   `auth`, `role('customer')`, and `validate(surplusReserveSchema)`.
6. **How is overselling avoided?** Reservation creation uses a conditional
   atomic MongoDB update that checks `availableQuantity - reservedQuantity`
   before incrementing `reservedQuantity`, plus compensation if saving the
   reservation document fails. It is not a full transaction — see the README
   limitations.
7. **How are surplus discounts shown?** `surplusController` derives
   `discountPercentage` from original and discounted prices; the marketplace
   shows discounted/original price, available quantity, and pickup window.
8. **What are the order statuses?** `pending`, `accepted`, `preparing`,
   `ready`, `completed`, `rejected`, and `cancelled`; `updateOrderStatus`
   allows only valid next transitions, and customers can cancel pending orders.
9. **How are reviews and ratings handled?** They are not implemented; they are
   listed under Future Scope in the README. Do not claim them in an interview.
10. **How did you deploy it?** GitHub `master` connects to Vercel (frontend,
    `frontend/vercel.json`, `VITE_API_URL`) and Render (backend, `render.yaml`,
    `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`), with MongoDB Atlas
    as the database. Secrets are configured in the hosting dashboards only.
