# Shree Nav Durga Travels — Online Booking System

A full-stack booking system for Shree Nav Durga Travels (Turbhe & Kalamboli, Navi
Mumbai) that replaces the paper "Order Form for Reservation / Cancellation" with an
online form, a Postgres database, and a staff admin panel.

## Tech stack

- **Next.js 16** (App Router, TypeScript) — public form + admin panel + Server Actions
- **Tailwind CSS 4** — styling
- **PostgreSQL on [Neon](https://neon.tech)** — database (free tier)
- **Prisma 6** — ORM
- **React Hook Form + Zod** — form state and validation (client and server)
- **jose** — signs the admin session cookie (HS256 JWT)
- **Render** — hosting (Node.js Web Service, free tier)

## Project structure

```
prisma/schema.prisma        Database schema (Booking, Passenger)
src/lib/                    prisma client, auth (session cookie), zod schemas, order no. generator
src/app/actions/            Server Actions: booking.ts (submit/order no.), auth.ts (login/logout)
src/app/page.tsx            Public booking form page
src/app/admin/login/        Admin login page
src/app/admin/page.tsx      Admin dashboard (protected)
src/components/             BookingForm, admin BookingsTable
src/proxy.ts                Route protection for /admin/* (Next.js "proxy"/middleware)
```

## Local setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Neon Postgres database**

   - Sign up at [neon.tech](https://neon.tech) (free, no card required) and create a project.
   - Copy the **pooled** connection string (it looks like
     `postgresql://user:password@ep-xxxx-pooler.region.aws.neon.tech/dbname?sslmode=require`).

3. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in the values:

   ```bash
   cp .env.example .env
   ```

   | Variable         | Description                                                                 |
   | ---------------- | ---------------------------------------------------------------------------- |
   | `DATABASE_URL`   | Neon Postgres connection string                                              |
   | `ADMIN_PASSWORD` | Password staff use to sign in at `/admin/login`                              |
   | `AUTH_SECRET`    | Random secret used to sign the admin session cookie — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |

4. **Run the database migration**

   This creates the `Booking` and `Passenger` tables in Neon and generates the Prisma client:

   ```bash
   npx prisma migrate dev --name init
   ```

5. **Start the dev server**

   ```bash
   npm run dev
   ```

   - Public booking form: http://localhost:3000
   - Admin panel: http://localhost:3000/admin/login (use the `ADMIN_PASSWORD` you set)

## Useful Prisma commands

```bash
npx prisma studio           # Browse/edit data in a local GUI
npx prisma migrate dev      # Create + apply a new migration after editing schema.prisma
npx prisma migrate deploy   # Apply pending migrations in production (used on Render, see below)
npx prisma generate         # Regenerate the Prisma client (runs automatically after install via postinstall)
```

## Deploying to Render

Render's free tier explicitly permits commercial use (Vercel's free Hobby tier does
not, which is why this project is deployed there instead).

1. **Push this repository to GitHub.**

2. **Create the Web Service on Render**

   - New → Web Service → connect your GitHub repo.
   - Runtime: **Node**
   - Build command: `npm install && npx prisma migrate deploy && npm run build`
   - Start command: `npm start`
   - Plan: **Free**

3. **Set environment variables on Render** (Settings → Environment): `DATABASE_URL`,
   `ADMIN_PASSWORD`, `AUTH_SECRET` — same values as your local `.env`, pointing at the
   same (or a separate production) Neon database.

4. **Deploy.** Render auto-deploys on every push to `main`. The build command runs any
   pending Prisma migrations against the Neon database before starting the app.

5. **Note for the client:** the free Render web service goes to sleep after 15 minutes
   without traffic and takes 30–60 seconds to wake up on the next visit. This is a
   deliberate tradeoff to keep hosting costs at zero — worth knowing so an idle morning
   doesn't look like a broken site.

## Notes for whoever maintains this next

- Admin auth is a single shared password (`ADMIN_PASSWORD`), not per-user accounts. If
  multiple staff need individual logins later, add [Auth.js](https://authjs.dev) on top
  — the existing `/admin` route protection in `src/proxy.ts` can stay largely as-is.
- Order numbers are `SNDT` + 6 random digits, checked for uniqueness against the
  database before use, with automatic retry on the rare collision.
- All validation (required fields, 10-digit mobile number, 1–6 passengers, 15-character
  passenger names, etc.) is defined once in `src/lib/validation.ts` and enforced both in
  the browser (via `@hookform/resolvers/zod`) and again on the server inside the
  `submitBooking` Server Action — never trust the client alone.

## Flight Reservation

Currently open without a password. To require the admin password again, set `FLIGHT_LOGIN_REQUIRED` to `true` in `src/lib/flight/access.ts`.

| Page | Path |
| ---- | ---- |
| Flight Order Form | `/flight-reservation` |
| Flight Bookings and Booking Ledger | `/flight-reservation/bookings` |
| Pax Details (saved passengers) | `/flight-reservation/pax-details` |

The tables and dropdown values come from migration `20261213090000_add_flight_module`; apply it with
`npx prisma migrate deploy` (the Render build already does this). How each field maps to the original
Access database is in [docs/flight-access-mapping.md](docs/flight-access-mapping.md).
