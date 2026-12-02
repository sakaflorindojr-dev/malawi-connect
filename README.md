# Malawi Connect

A Malawi-focused services marketplace with a Node.js/Express API and MySQL database.

## Requirements

- Node.js 20 or newer
- MySQL 8 or MariaDB 10.11

## Run locally

1. Copy `.env.example` to `.env` and set your MySQL connection details. Set a unique session secret; generate one with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. Install dependencies and initialize the database. The MySQL account in `.env` needs permission to create the database and tables.

   ```powershell
   npm.cmd install
   npm.cmd run db:setup
   ```

3. Bootstrap an admin account. Temporarily set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `.env` (use a unique password of at least 12 characters), then run:

   ```powershell
   npm.cmd run admin:create
   ```

   Remove the `BOOTSTRAP_ADMIN_*` values from `.env` after the account is created. Admins cannot be created through public sign-up.

4. Start the server and open the URL:

   ```powershell
   npm.cmd start
   ```

   Visit `http://localhost:3000`. Use **Sign in** to create a member account or log in. The admin dashboard is at `/admin` and requires the bootstrapped admin account.

Do not open the HTML files with Live Server or `file://`; the pages need the API server. `.env` is ignored by Git and should never be committed.

## Backend functionality

- Member registration and login with bcrypt password hashes and MySQL-backed HTTP-only sessions
- Public approved-listing search and listing detail APIs
- New business submissions stored as pending until an admin reviews them
- Admin-only listing review, approval, rejection, and status changes
- Input validation, request rate limits, same-origin checks, and security headers
- Six sample approved listings seeded by `npm.cmd run db:setup`

### API routes

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/api/health` | Public |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Public |
| `POST` | `/api/auth/logout` | Signed-in session |
| `GET` | `/api/listings` | Public |
| `GET` | `/api/listings/:id` | Public |
| `POST` | `/api/listings` | Public; new listings are pending |
| `GET` | `/api/admin/listings` | Admin |
| `PATCH` | `/api/admin/listings/:id/status` | Admin |

## Current limitations

This is a local MVP backend, not a production launch configuration. Before going public, deploy behind HTTPS, configure production secrets and database permissions, add email verification and password recovery, and review privacy, backup, monitoring, and data-retention requirements. Favorites remain browser-local; bookings, payments, image uploads, and reviews are not implemented.

If HTTPS is terminated by a reverse proxy, set `TRUST_PROXY` to the number of trusted proxy hops so secure session cookies and client IP rate limits work correctly. Leave it at `0` for local development and never trust unverified proxy hops.
