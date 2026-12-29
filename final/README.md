# Hide & Heritage — Leather Jacket Store

A small, beginner-friendly store built with Node.js, Express, MongoDB/Mongoose and EJS. The customer storefront and server-rendered admin share the backend; a separate React/Vite admin uses its JWT REST API. Product imagery defaults to a locally stored SVG placeholder. There are no runtime image-host dependencies, payment gateway, Azure services, or mobile app.

## Requirements

- Node.js 18 or newer and npm
- A local MongoDB server (default: `mongodb://127.0.0.1:27017/leather_jacket_store`)

The database name is intentionally separate from the existing `web-app` project.

## Setup

1. Start MongoDB.
2. Copy `.env.example` to `.env`; set long, unique `SESSION_SECRET` and `JWT_SECRET` values and adjust `MONGODB_URI`, `PORT`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Install server dependencies from this project folder:

   ```bash
   npm install
   ```

4. Seed sample categories, jacket products, and demo users (see the destructive warning below).
5. Start the Express server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. The storefront, EJS admin, and API are served by this process.

6. In another terminal, install and run the React admin:

   ```bash
   npm run admin:install
   npm run admin:dev
   ```

   Open the Vite URL shown (normally `http://localhost:5173`). To change the API URL, copy `services/admin/.env.example` to `services/admin/.env`, edit `VITE_API_URL`, and restart Vite.

## Seed data warning — read before running

**The seed script permanently deletes all existing users, categories, products, and orders in the database named by `MONGODB_URI`. Back up important data and verify the database name first.** It refuses to run unless explicitly confirmed.

PowerShell:

```powershell
$env:SEED_CONFIRM = "YES"; npm run seed; Remove-Item Env:SEED_CONFIRM
```

macOS/Linux:

```bash
SEED_CONFIRM=YES npm run seed
```

Default demo accounts after seeding:

- Admin: `admin@leatherstore.local` / `ChangeMe123!` (or the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values in `.env`)
- Customer: `customer@leatherstore.local` / `Customer123!`

Change the default admin password immediately. These credentials are for local development only.

## Screens and features

- Customer: featured home page, product catalogue, categories, product details, search, pagination, registration/login/logout, session cart, checkout/order placement, and order history.
- EJS admin at `/admin`: dashboard, product create/list/delete/feature toggle and local image upload, category create/list/delete, order status updates, password change.
- React admin: JWT login and protected views for dashboard, product/category CRUD, order status management, and password change.
- REST API under `/api`: customer account/login/current-user, product/category listing/detail/filter/search/pagination, order placement and own-order history; admin login/password, dashboard, product/category/order administration.
- Checkout records orders only; no payment details or payment processing are collected.

Uploaded images are saved under `public/uploads/` and served locally. If no image is uploaded, the included `public/images/jacket-placeholder.svg` is shown. The React admin supports an existing local image path; use the EJS admin for file uploads.

## Validation and production build

```bash
npm run admin:build
npm start
```

The React build output is written to `services/admin/dist`. There is no configured lint script. The API health check is `GET http://localhost:3000/api/health`. MongoDB must be running for server startup, data-backed requests, and API smoke tests.

## Main paths

```text
server.js                 Express app and session setup
routes/store.js           EJS storefront, accounts, cart and checkout
routes/admin.js           Session-protected EJS admin
routes/api.js             JWT REST API
models/                   Mongoose User, Category, Product and Order
views/                    EJS templates
public/                   CSS, local placeholder and uploaded images
services/admin/           React/Vite JWT admin
seed.js                   Explicitly-confirmed local sample data script
```
