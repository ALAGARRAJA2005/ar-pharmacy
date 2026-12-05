# AR Pharmacy Backend API

Node.js + Express.js + MongoDB Atlas + JWT RBAC + Cloudinary + Socket.IO backend for the AR Pharmacy e-commerce mobile application.

## Setup

1. Copy `.env.example` to `.env` and fill in your credentials:
   - `MONGODB_URI`: Your MongoDB Atlas connection string.
   - `JWT_SECRET`: Strong secret string for signing JWT tokens.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Restricted admin login credentials.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary credentials for product image storage.

2. Install dependencies:
   ```bash
   npm install
   ```

3. Seed the restricted admin account and sample pharmacy catalog:
   ```bash
   npm run seed
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Run automated API & RBAC tests:
   ```bash
   npm test
   ```
