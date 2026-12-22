# SSR Technologies — Institute & Computer Lab Portal

Full-stack web application for **SSR Technologies** built with React, TypeScript, Tailwind CSS v4, Express, and SQLite (`node:sqlite` on Node 22).

## Key Features

- **Public Course Catalog (`/`) & Syllabus Pages (`/courses/:slug`)**: Searchable and mode-filterable catalog seeded with all 13 official courses, structured module syllabi, and online enrollment.
- **Online Student Registration (`/register`)**: Self-registration for online students with bilingual English & Telugu validation; redirects to `/login` without auto-logging in. In-person students are added by an administrator.
- **Role-Separated Login (`/login`)**:
  - **Student Login**: Sign in via email or 10-digit phone number, followed by the optional ₹500 Computer Lab Membership offer screen and simulated Razorpay checkout.
  - **Admin Login**: Clean un-prefilled login supporting a one-time First-Run Admin Claim/Setup form or `ADMIN_EMAIL` / `ADMIN_PASSWORD` environment variables.
- **Computer Lab Membership Card (₹500)**: Sequential ID (`SSR-M-000101`), interactive front-and-back card view, downloadable PNG export, 30 free Computer Lab hours, and 10% course fee discount at enrollment.
- **Student Dashboard (`/student`)**: Enrolled courses, module progress tracking, fee/discount breakdown, membership card & PNG export, remaining lab hours, and payment history.
- **Admin Console (`/admin`)**: KPIs, Student CRUD & multi-filters, All Course Views overview, Live Logged-In Student Sessions with heartbeat & force-logout, Membership & Lab Hours audit adjustments, and Course CRUD.

## Local Setup (Node 22)

1. Copy `.env.example` to `.env` and optionally configure `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`.
   - **Sample Seeded Students** (default password `Student@123` unless `DEMO_STUDENT_PASSWORD` is set):
     - Online Student (with active Computer Lab Membership `SSR-M-000101`): `arjun.kumar@ssrtech.edu` or `9876543210`
     - In-Person Student (no membership yet): `priya.reddy@ssrtech.edu` or `9123456780`
   - **Admin Setup**: Visit `/login`, select **Admin**, and either complete the first-run Admin Setup form or sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` if configured.

## Live Payment Gateway & Real Bank Transfer Integration

The application enforces server-side verified payment orders before unlocking any course or issuing a Computer Lab Membership:

1. **Automated Razorpay Live Gateway (Scanner QR, UPI, NetBanking & Cards)**:
   - Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `.env` (or deployment environment secrets).
   - `POST /api/payments/orders` creates a real order via Razorpay Orders API, opens `https://checkout.razorpay.com/v1/checkout.js`, verifies the `razorpay_signature` HMAC-SHA256 + payment capture status on `/api/payments/razorpay/verify` (and `/api/payments/razorpay/webhook`), and unlocks the course/membership automatically.
2. **Direct Merchant UPI QR Scanner & Bank Transfer (UTR Verification)**:
   - Even before connecting Razorpay merchant keys, an Admin can enter the institute's real `MERCHANT_UPI_ID` and Bank Account/IFSC in **Admin Console → Payments & Bank** (or `.env`).
   - Students receive a scannable `upi://pay` QR code / UPI app link / NEFT-IMPS details for exact INR amounts, transfer money directly to SSR Technologies' account, and submit their 12-digit Bank UTR for admin confirmation and unlock.


## Vercel Deployment

The project is pre-configured for Vercel with Node 22:

- `vercel.json` routes `/api/(.*)` to `/api/index.ts` and falls back SPA routes to `/index.html`.
- `npm run build` compiles the Vite frontend into `dist/`.
- On Vercel serverless functions, `node:sqlite` defaults to `/tmp/ssr-tech.db` unless a persistent database path or external database is attached.
- Set `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in Vercel Project Environment Variables before deploying.
