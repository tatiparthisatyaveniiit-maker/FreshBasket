# FreshBasket — Fruit Inventory Management & Online Ordering Application

A complete, production-ready full-stack web application built for a neighborhood fruit shop to digitize online ordering, real-time inventory tracking, low-stock alerts, and instant owner notifications.

## Tech Stack

- **Frontend:** React 18, Vite, React Router 7, Tailwind CSS, Lucide React, Recharts, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO
- **Database:** PostgreSQL (Neon-ready SSL pool + transactional stock updates)
- **Authentication:** JWT + bcrypt password hashing + Role-Based Authorization (`customer` & `admin`)
- **Integrations:**
  - **Socket.IO** for instant real-time order popups & low-stock alerts
  - **Nodemailer** for owner email alerts on new orders & low stock
  - **Cloudinary** for fruit image uploads (with automatic local `/uploads` fallback when keys aren't configured)

---

## Project Structure

```
freshbasket/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js            # HTTP + Socket.IO entry point
│       ├── app.js               # Express middleware & routes
│       ├── config/              # env, PostgreSQL pool, Cloudinary, Socket.IO
│       ├── database/            # schema.sql, migrate.js, seed.js
│       ├── middleware/          # JWT auth, role guard, Multer upload, error handler
│       ├── services/            # Nodemailer emails, DB/Socket notifications
│       ├── controllers/         # auth, products, orders (transactional), admin
│       └── routes/              # REST API routers
└── frontend/
    ├── .env.example
    ├── package.json
    ├── public/images/           # Bundled fruit & hero photography
    └── src/
        ├── context/             # AuthContext, CartContext (localStorage + DB sync), ToastContext
        ├── components/customer/ # Navbar, Footer, ProductCard, CartDrawer
        ├── components/admin/    # AdminLayout, NotificationPopup, OrderDetailModal, ProductFormModal
        └── pages/               # Customer storefront & separate Admin Owner Console
```

---

## Quick Start

### 1. Configure Backend Environment

```bash
cd freshbasket/backend
cp .env.example .env
```

Update `backend/.env` with your credentials:
- `DATABASE_URL` — your Neon PostgreSQL connection string (`postgresql://...?sslmode=require`) or local Postgres URL
- `DB_SSL=true` — set to `true` for Neon / cloud PostgreSQL
- `JWT_SECRET` — any strong random secret string
- `EMAIL_USER` / `EMAIL_PASS` — optional Gmail address + 16-character App Password for owner email alerts
- `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — optional (falls back to local disk `/uploads` seamlessly if left blank)

### 2. Install, Migrate & Seed Database

```bash
cd freshbasket/backend
npm install
npm run db:setup
npm run dev
```

The backend runs on `http://localhost:5000`.

### 3. Run the Frontend

```bash
cd freshbasket/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api`, `/uploads`, and `/socket.io` straight to the backend.

---

## Default Seeded Accounts

| Role | Email | Password | URL |
|---|---|---|---|
| **Admin (Shop Owner)** | `owner@freshbasket.com` | `Admin@123` | `http://localhost:5173/admin/login` |
| **Customer** | `satyaveni@example.com` | `Customer@123` | `http://localhost:5173/login` |

> Remember to change `ADMIN_PASSWORD` and `JWT_SECRET` before deploying to production.

---

## Key Features & Workflows

### Customer Storefront
- Fresh green, white, and soft yellow visual identity with responsive mobile-first layout
- Homepage with hero section, popular categories, featured fruits, and Why Choose Us highlights
- Full shop catalog with search, category filter, price sorting, and `In Stock Only` toggle
- Product detail page with origin, stock level indicator, per-kg quantity selector, and related fruits
- Persistent shopping cart: `localStorage` for guests, automatically merged & synced to PostgreSQL on customer login
- Checkout with COD payment, server-side price verification, row-locked transactional stock deduction, and **idempotency key** protection against duplicate double-click orders
- Order confirmation page with unique order code (`ORD1001`, `ORD1002`, ...) and live order status tracker in **My Orders**

### Admin Owner Console (`/admin`)
- Visually distinct dark-forest sidebar & slate operational workspace
- Protected by JWT role authorization on both frontend and backend
- **Overview:** 6 KPI cards, 7-day revenue area chart, order status donut chart, low-stock warning banner, recent orders, and low-stock watchlist
- **Inventory:** Add/edit/delete fruits, drag-upload images (Cloudinary or local fallback), quick stock adjustment (`-1` / `+5`), availability toggle, and configurable low-stock threshold
- **Orders:** Filter & search all orders, update status (`Pending → Accepted → Preparing → Out for Delivery → Delivered`), or cancel with automatic transactional stock restoration
- **Real-Time Notifications:** Instant Socket.IO popup card, notification badge, optional Web Audio alert chime toggle, click-to-view order details, and full searchable history

---

## Database Tables

1. `users` — customer & admin accounts with bcrypt password hashes
2. `products` — fruit inventory, pricing per kg, stock, availability, image metadata
3. `orders` — unique `order_code`, idempotency key, address, totals, workflow status
4. `order_items` — line items with snapshotted price/name/image
5. `notifications` — order, low-stock, and cancellation alert history (`JSONB` payload)
6. `cart_items` — persistent logged-in customer shopping cart
7. `shop_settings` — configurable low-stock alert threshold
8. `contact_messages` — persisted messages from the Contact Us page

---

## API Overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer |
| POST | `/api/auth/login` | Public | Login customer or admin |
| GET/PUT | `/api/auth/me` | Auth | View / update profile |
| GET/PUT | `/api/auth/cart` | Auth | Fetch / sync DB cart |
| POST | `/api/auth/contact` | Public | Submit contact form |
| GET | `/api/products` | Public | List/search/filter/sort fruits |
| GET | `/api/products/:idOrSlug` | Public | Fruit details + related |
| POST | `/api/orders` | Auth | Place idempotent transactional order |
| GET | `/api/orders/my` | Auth | Customer order history |
| GET | `/api/admin/dashboard` | Admin | KPIs, charts, low-stock alerts |
| GET/POST/PUT/DELETE | `/api/admin/products` | Admin | Full inventory CRUD + image upload |
| PATCH | `/api/admin/products/:id/stock` | Admin | Quick stock & availability toggle |
| PUT | `/api/admin/settings/threshold` | Admin | Configure low-stock threshold |
| GET/PATCH | `/api/admin/orders` | Admin | List orders & update status/cancel |
| GET/PATCH | `/api/admin/notifications` | Admin | Notification history & read states |
