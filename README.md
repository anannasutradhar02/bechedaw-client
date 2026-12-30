# Bechedaw.com

Community Buy & Sell Marketplace for Pre-Owned Goods — a full-stack, role-based web platform connecting buyers, verified sellers, and administrators with moderated listings, Stripe checkout, atomic sold-state synchronization, wishlist alerts, and an AI shopping assistant.

## Purpose

Bechedaw.com eliminates the trust, search, and payment issues of informal social media buy-and-sell groups by providing seller approval workflows, listing moderation, MongoDB-backed filtering and analytics, server-verified Stripe payments, order-gated buyer reviews, and double-order protection so sold items remain locked across the storefront.

## Live URLs

- Client (Frontend): https://bechedaw-client.vercel.app
- Server (Backend API): https://bechedaw-server.vercel.app

## Key Features

- Role-Based Authentication & Authorization: BetterAuth integration with JWT/session verification and role guards (`admin`, `seller`, `user`), including seller application and approval tracking (`pending`, `approved`, `rejected`).
- Moderated Listings & Sold Synchronization: Admin approval workflow, `includeSold=true` support, and atomic `markListingAsSold` / `restoreListingAvailability` handling across orders, Stripe verification, payment updates, and refunds.
- Advanced Search, Filtering, Sorting & Pagination: Backend MongoDB queries for keyword search, category, condition, location, price range, featured items, sorting, and pagination.
- Stripe Payment & Order Lifecycle: Server-side total calculation, duplicate-payment guards, `/api/payments/stripe/checkout` and `/api/payments/stripe/verify`, and status tracking (`pending`, `confirmed`, `shipped`, `delivered`, `completed`, `cancelled`, `refunded`).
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
- dotenv
- nodemon

### Client (`bechedaw-client`)

- next
- react
- react-dom
- tailwindcss

## Environment Variables

- Server (`.env`): `PORT`, `MONGODB_URI`, `CLIENT_URL`, `STRIPE_SECRET_KEY`, `STRIPE_CURRENCY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, Gemini API key, and email service credentials.
- Client (`.env.local`): `NEXT_PUBLIC_API_URL` and public auth/client configuration keys.