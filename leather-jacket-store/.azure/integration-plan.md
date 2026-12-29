# Integration hand-off

## Backend
- Folder: project root (`D:\Study\semester_5\Web Technologies\leather-jacket-store`)
- Run: `npm run dev` (or `npm start`); Express port `3000` by default.
- Build: Node.js runtime; no compile step.
- Health: `GET /api/health`.
- Database: MongoDB/Mongoose; database `leather_jacket_store`. Models in `models/`; no SQL schema migrations required. Do not add seed data during integration. Seed is opt-in and destructive.
- Env: `MONGODB_URI`, `PORT`, `SESSION_SECRET`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## Frontend
- Customer storefront and session admin: EJS templates in `views/`, served by the backend.
- React admin folder: `services/admin/`; install with `npm --prefix services/admin install`, dev `npm --prefix services/admin run dev`, build `npm --prefix services/admin run build`; API base URL `VITE_API_URL` in `services/admin/.env`.
- Live API client seam: `services/admin/src/App.jsx` (`request()` and `API` constant). React admin already calls the REST API; no mock client/data files or mock state switcher are present.
- Local imagery: `public/images/jacket-placeholder.svg`; uploads under `public/uploads/`. No runtime remote image URLs.

## API route inventory
- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/password`
- `POST /api/admin/login`
- `GET /api/categories`
- `GET /api/products` (category, featured, q, minPrice, maxPrice, page, limit); `GET /api/products/:id` (slug or Mongo ID)
- `POST /api/orders`, `GET /api/orders/mine`
- Admin bearer-token routes: `PATCH /api/admin/auth/password`, `GET /api/admin/dashboard`
- Admin products: `GET|POST /api/admin/products`, `PUT|DELETE /api/admin/products/:id`
- Admin categories: `GET|POST /api/admin/categories`, `PUT|DELETE /api/admin/categories/:id`
- Admin orders: `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`

## Data and services
- Shared backend/data: Express + MongoDB/Mongoose; JWT and session-based authentication.
- Essential: Node.js/Express API, MongoDB, EJS storefront/admin.
- Enhancement: React/Vite admin SPA.
- There are no cloud services, external storage, seed fixtures required for integration, or local duplicate product types to remove.
