# Hide & Heritage — Web Technologies Lab Final

**Student name:** Fa24-BCS-139_Final  
**Registration number:** FA24-BCS-139  
**N:** 39 · **P:** 12 products · **Q:** 7 units per product · **T:** Rs. 3,900 free-shipping threshold

This project keeps the existing Hide & Heritage leather-store look and serves it with Express, EJS, MongoDB, and Mongoose. Product data and cart state are handled on the server. No React or client-side rendering framework is used.

## Run locally

Requirements: Node.js 20.19.0 or newer and a running MongoDB server.

1. Copy `.env.example` to `.env`.
2. Set `MONGO_URI` to your MongoDB connection string and replace `SESSION_SECRET` with a long, unique secret. `PORT` is optional and defaults to `3000`.
3. From this folder, run:

   ```sh
   npm install
   npm run seed
   npm start
   ```

4. Open `http://localhost:3000`.

The seed command replaces the products collection in the database named by `MONGO_URI` with exactly 12 sample jackets. It does not delete other collections. Run it again at any time to restore the sample catalog.

## Routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Show all products from MongoDB, or the empty-catalog message. |
| GET | `/products/:id` | Show a product by MongoDB ID; invalid or missing IDs return a styled 404. |
| GET | `/cart` | Show session cart items, totals, shipping, and free-shipping progress. |
| POST | `/cart/add/:id` | Add a product after validating availability and the per-product limits. |
| POST | `/cart/update/:id` | Change a cart quantity or remove it when quantity is zero or less. |
| POST | `/cart/remove/:id` | Remove one product from the session cart. |
| POST | `/cart/clear` | Empty the session cart. |
| GET | any other path | Show the shared styled 404 page. |

Static CSS and images are served from `public/`.

## Personal limits

The last two digits of the registration number give `N = 39`.

- `P = (N mod 5) + 8 = 12` seeded products.
- `Q = (N mod 5) + 3 = 7` maximum units of one product in a cart.
- `T = N × 100 = Rs. 3,900` subtotal for free shipping; shipping below T is Rs. 200.

## Files changed for the lab

- `.env.example`
- `README.md`
- `app.js`
- `config/database.js`
- `config/lab.js`
- `middleware/cartAndFlash.js`
- `middleware/requestLogger.js`
- `models/Product.js`
- `package-lock.json`
- `package.json`
- `public/css/final.css`
- `public/images/Lestherjacket_2.jpg`
- `public/images/leather_jacket.jpg`
- `public/images/leather_jacket_3.jpg`
- `public/images/leather_jacket_4.jpg`
- `FA24-BCS-139-final.pdf`
- `routes/cart.js`
- `routes/store.js`
- `seed.js`
- `server.js`
- `views/cart.ejs`
- `views/error.ejs`
- `views/index.ejs`
- `views/not-found.ejs`
- `views/partials/footer.ejs`
- `views/partials/header.ejs`
- `views/partials/product-card.ejs`
- `views/product.ejs`

## AI tools

GitHub Copilot (Copilot SDK in VS Code). No other AI tools were used.
