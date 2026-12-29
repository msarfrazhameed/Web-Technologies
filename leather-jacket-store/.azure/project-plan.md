# Leather Jacket Store Project Plan

**Status: Approved by user on 2026-12-29**

## Goal

Create a beginner-friendly e-commerce project at `D:\Study\semester_5\Web Technologies\leather-jacket-store`, separate from the existing `web-app`. It will sell leather jackets with a fresh, distinct visual identity while preserving the existing application's web and API functionality.

## Architecture

- JavaScript and Node.js.
- Express and MongoDB/Mongoose for the server and persistent data.
- EJS for the customer storefront and server-rendered admin pages.
- JWT-protected REST API for administrator operations and customer shop operations.
- React and Vite for a separate admin SPA that consumes the REST API.
- Local product-image uploads; do not require Azure or other cloud services.
- Use verified free-to-use jacket imagery when suitable. Otherwise show a simple local placeholder icon so images can be added later. Do not rely on remote image URLs at runtime.
- Use a distinct database name and configuration from the existing application.
- Do not modify the existing `web-app`.

## Customer storefront

- Home page with featured jackets and category links.
- Product catalogue, category browsing, product details, search, and pagination.
- Customer registration, login, and logout using sessions.
- Cookie-based cart and checkout that creates orders.
- Responsive, simple leather-store styling distinct from the reference UI.

## EJS admin

- Admin-only dashboard.
- Product create, read, update, and delete, with local image upload and featured flag.
- Category management.
- Order list/details and order-status updates.
- Admin password change.

## REST API

- Admin login and password change.
- Product/category/order administration endpoints protected for admins.
- Customer registration, login, current-user endpoint, catalogue, product details, and search/filter/pagination.
- Customer order creation and own-order history.
- Validate submitted data and calculate order prices from stored product prices.
- No native Android client; retain the customer API so another client can use it later.

## React/Vite admin

- Admin login and protected routes.
- Dashboard, product management, category management, orders/status management, and password change.
- Use the REST API for data; do not introduce a second database or duplicate backend.
- Keep the UI straightforward and visually distinct from the existing React admin.

## Delivery and validation

- Include a seed script with sample leather-jacket categories, products, and local demo accounts. Clearly warn before any operation that clears existing data.
- Include setup instructions for MongoDB, the Express server, the React development server, production build, and demo login.
- Validate with the available lint/build checks and targeted API smoke tests.
- Keep the implementation minimal and readable; no deployment provisioning, payment gateway, or native mobile app is in scope.
