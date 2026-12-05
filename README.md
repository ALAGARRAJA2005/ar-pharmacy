# AR Pharmacy — Full-Stack E-Commerce Mobile Application

A complete, role-separated e-commerce platform built with **React Native (Expo + TypeScript)**, **Node.js**, **Express.js**, **MongoDB Atlas**, **JWT + Role-Based Access Control (RBAC)**, **Cloudinary**, and **Socket.IO** for real-time order tracking.

## Project Structure

- `backend/` — Express REST API, Mongoose models (`User`, `Product`, `Cart`, `Order`), JWT RBAC middleware, Cloudinary image upload pipeline, Socket.IO real-time order events, and automated integration tests.
- `mobile/` — React Native (Expo) mobile app with strictly separated **Customer** and **Admin** portals.

## Quick Start

### 1. Backend Setup (`backend/`)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set:
- `MONGODB_URI` — Your MongoDB Atlas connection string
- `JWT_SECRET` — A secure random string (32+ characters)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Restricted administrator credentials
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Your Cloudinary credentials

Install dependencies, seed the restricted admin account and sample catalog, and start the server:

```bash
npm install
npm run seed
npm run dev
```

Run backend tests:
```bash
npm test
```

### 2. Mobile App Setup (`mobile/`)

```bash
cd mobile
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env`:
- Android Emulator: `http://10.0.2.2:5000`
- Physical Device (Expo Go on same Wi-Fi): `http://<YOUR_PC_LAN_IP>:5000`
- Web / iOS Simulator: `http://localhost:5000`

Install & run:
```bash
npm install
npx expo start
```

## Key Features & Security

- **Restricted Admin Access**: Public registration (`POST /api/auth/register`) always creates a `user` account. Admin accounts are provisioned via environment-backed seed (`ensureAdminUser`) and must authenticate through the separate `Admin Sign In` portal (`POST /api/auth/admin/login`). Customer accounts are blocked from Admin routes (HTTP 403), and Admin accounts are blocked from Customer sign-in.
- **Cash on Delivery (COD) Only**: Checkout validates `paymentMethod === 'COD'` on both frontend and backend, rejecting any non-COD payment attempts.
- **Order Tracking Lifecycle**: Supports real-time updates across all 7 statuses:
  `Order Placed` → `Order Confirmed` → `Preparing / Processing` → `Ready for Delivery` → `Out for Delivery` → `Delivered` (plus `Cancelled` with automatic stock restoration).
