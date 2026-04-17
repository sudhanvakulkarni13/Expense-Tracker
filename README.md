# Expense Tracker (MERN)

Includes:
- Landing page
- Signup/Login pages using basic User ID + Password
- Session-based auth using opaque server token (no JWT)
- Per-user categories and expenses

## Quick Start

1. Create a server env file:

   Create `server/.env` with:

   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/expense_tracker
   SESSION_TTL_DAYS=7

   Optional:
   - `SESSION_TTL_DAYS` (default `7`)

2. Create a client env file (optional if API is localhost:5000):

   Create `client/.env` only if your API is not on localhost:5000:

   VITE_API_URL=http://localhost:5000

3. Install root dev dependency:

   npm install

4. Run client + server together:

   npm run dev

## Scripts

- npm run dev: Run client and server together.
- npm run dev:client: Run the Vite client only.
- npm run dev:server: Run the Express API only.
- npm run build: Build the client.
- npm run start: Start the API server.

## API (initial)

- GET /api/health
- POST /api/auth/signup
- POST /api/auth/login
- GET /api/auth/me
- POST /api/auth/logout
- GET /api/categories
- GET /api/expenses?month=YYYY-MM
- POST /api/expenses
- GET /api/expenses/summary?month=YYYY-MM
