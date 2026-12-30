# Bechedaw.com

Community Buy & Sell Marketplace for Pre-Owned Goods — a full-stack, role-based web platform connecting buyers, verified sellers, and administrators with moderated listings, Stripe checkout, atomic sold-state synchronization, wishlist alerts, and an AI shopping assistant.

## Purpose

Bechedaw.com eliminates the trust, search, and payment issues of informal social media buy-and-sell groups by providing seller approval workflows, listing moderation, MongoDB-backed filtering and analytics, server-verified Stripe payments, order-gated buyer reviews, and double-order protection so sold items remain locked across the storefront.

## Live URLs

- Client (Frontend): https://bechedaw-client-sand.vercel.app
- Server (Backend API): https://bechedaw-server-fawn.vercel.app

## Key Features

- Role-Based Authentication & Authorization: BetterAuth integration with HMAC-signed custom tokens (`bechedaw_token`), JWKS/session verification, cross-site cookie support (`SameSite=None; Secure` in production), and role guards (`admin`, `seller`, `user`), including seller application and approval tracking (`pending`, `approved`, `rejected`).
- Google OAuth Flow & Session Sync: Server-side `/api/auth/google` and `/api/auth/google/callback` handling with `redirect_to` origin forwarding, `bechedaw_token` / `bechedaw_session` cookie persistence, and `src/lib/auth-client.js` + `src/app/login/page.jsx` token/user synchronization.
- Moderated Listings & Sold Synchronization: Admin approval workflow, `includeSold=true` support, and atomic `markListingAsSold` / `restoreListingAvailability` handling across orders, Stripe verification, payment updates, and refunds.
- Advanced Search, Filtering, Sorting & Pagination: Backend MongoDB queries for keyword search, category, condition, location, price range, featured items, sorting, and pagination.
- Stripe Payment & Order Lifecycle: Server-side total calculation, duplicate-payment guards, `/api/payments/stripe/checkout`, `/api/payments/stripe/verify`, webhook support, and status tracking (`pending`, `confirmed`, `shipped`, `delivered`, `completed`, `cancelled`, `refunded`).
- Wishlist & Price-Drop Alerts: Persistent wishlist toggling, `SOLD` badges, disabled ordering on sold listings, and price-drop notifications.
- Role Dashboards & Analytics: Dedicated dashboards for buyers, approved sellers, and admins using MongoDB aggregation pipelines, plus buyer reviews for delivered orders.
- AI Shopping Assistant (Bechedaw Assistant): Backend-routed Gemini assistant to help discover listings and answer platform questions while keeping API keys on the server.

## Test Credentials

Replace the placeholder passwords below with your actual seeded evaluation accounts before final submission:

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| Admin | admin@bechedaw.com | AdminPass123 | Platform analytics, user/seller moderation, listings, orders, transactions, reviews |
| Seller | seller@bechedaw.com | SellerPass123 | Approved seller (`sellerStatus: "approved"`) with listing management, sales, and buyer access |
| User (Buyer) | buyer@bechedaw.com | BuyerPass123 | Buyer access for browsing, wishlist, orders, and reviews |

## NPM Packages Used

### Server (`bechedaw-server`)

- express
- mongodb
- stripe
- jose
- dotenv
- nodemon

### Client (`bechedaw-client`)

- next
- react
- react-dom
- better-auth
- tailwindcss

## Environment Variables

- Server (`.env` / Vercel): `PORT`, `NODE_ENV`, `COOKIE_SAME_SITE`, `CLIENT_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and email service credentials.
- Client (`.env.local` / Vercel): `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `MONGODB_URI`, `MONGODB_DB_NAME`, `GOOGLE_CLIENT_ID` (if client-side provider is used), and public client configuration keys.

## Google Cloud Console Setup

- **Authorized JavaScript origins:** `https://bechedaw-client-sand.vercel.app`, `https://bechedaw-server-fawn.vercel.app`
- **Authorized redirect URIs:** `https://bechedaw-server-fawn.vercel.app/api/auth/google/callback` (and `https://bechedaw-client-sand.vercel.app/api/auth/callback/google` if using client BetterAuth callback)

