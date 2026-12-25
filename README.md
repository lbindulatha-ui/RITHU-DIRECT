# RYTHU DIRECT 2.0

Full-stack agriculture marketplace for farmers, buyers, and administrators.

## Project structure

- `server.js` - Express API entry point
- `routes/` - authentication, farmer, crop, market price, buyer, and admin APIs
- `middleware/` - JWT authorization, validation, rate limiting, and errors
- `config/db.js` - PostgreSQL pool
- `schema.sql` - existing database schema, for review only
- `client/` - React + Vite frontend

## Local environment setup

The backend reads `.env` from the project root. No `.env` file is created or overwritten by the app. To create one manually on Windows, first copy the safe template only when a local file does not already exist:

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0'
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' } else { Write-Output '.env exists; it was not overwritten.' }
notepad .env
```

In `.env`, set your local `DB_NAME`, `DB_USER`, and `DB_PASSWORD`, or set `DATABASE_URL` and leave the individual database values unused. Replace the `JWT_SECRET` placeholder with a random value of at least 32 characters. Generate one locally:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the output directly into your local `.env`; do not commit or share it. The template includes the backend port, CORS origins, database SSL options, JWT expiry, auth rate-limit settings, and cookie secure flag. `VITE_API_URL` in `client/.env.example` is optional; when blank, the frontend uses its current hostname on port `5000`.

Install dependencies if needed:

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0'
npm install
npm install --prefix client
```

## Database compatibility

The existing schema contains the authentication requirements:

- `users`: unique non-null `phone`, nullable unique `email`, `password_hash VARCHAR(255)`, and a role check for `farmer`, `buyer`, or `admin`.
- `farmer_profiles`: unique `user_id` foreign key to `users`, plus `district`, `mandal`, and `village`.
- `buyer_profiles`: unique `user_id` foreign key to `users`, plus `organization_name`, `contact_person`, `buyer_type`, and `address`.

The user and profile tables have the required foreign keys and uniqueness constraints. Registration relies on these existing constraints; input emails are normalized to lowercase. No schema changes or migrations were made, and no live PostgreSQL connection or database data was accessed in this preparation.

The schema in `schema.sql` is review-only. The server does not run schema changes automatically. `GET /api/health` reports API and PostgreSQL availability.

## Authentication endpoints

- `POST /api/auth/register/farmer` - create a farmer account.
- `POST /api/auth/register/buyer` - create a buyer account.
- `POST /api/auth/login` - sign in with an Indian mobile number and password.
- `POST /api/auth/logout` - clear the current session cookie.
- `GET /api/auth/me` - return the authenticated user's profile.
- `GET /api/farmers/profile` and `GET /api/buyers/profile` - role-protected profile endpoints.

Successful registration and login return an `HttpOnly`, `SameSite=Lax` session cookie scoped to `/api`; the JWT is not returned to frontend JavaScript. HTTPS deployments set `NODE_ENV=production` so the cookie is also `Secure`. Keep the frontend and API on the same site (or behind a same-site reverse proxy), configure `CORS_ORIGIN` with the exact frontend origins, and use a random `JWT_SECRET` of at least 32 characters. Browser requests include credentials and unsafe cookie-authenticated requests are checked against configured origins. The API reloads each account's role and status from PostgreSQL for protected requests.

JWTs use HS256 and default to a seven-day expiry (`JWT_EXPIRES_IN`); cookie expiry follows token expiry. Logout expires the browser cookie but cannot revoke a copied stateless JWT before its expiry. Immediate revocation needs a server-side session/revocation store and a separately reviewed schema/design change; none was introduced here.

There is no public admin registration endpoint. Password recovery and Remember Me are not offered because no recovery flow or separate session-duration system exists.

## Private admin provisioning

An authorized operator can prepare an admin account by running this command from the project root:

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0'
npm run provision:admin
```

The script requires configured database values, prompts for account details, reads the password without echoing it, hashes it with bcrypt, checks for duplicate mobile/email, and requires the operator to type `CREATE ADMIN` before opening a database connection. It inserts only into the existing `users` table. **Do not run this command until an authorized operator has approved creating the account.** No admin account was created during this work; there is no hardcoded default admin.

## Authentication tests and service commands

Run the auth HTTP tests against a mocked PostgreSQL pool (no database records are created), then check backend syntax:

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0'
npm test
npm run check
```

After configuring `.env` and ensuring the existing schema is already present, the read-only live connection check is:

```powershell
Invoke-RestMethod 'http://localhost:5000/api/health'
```

Start the backend and frontend in separate PowerShell terminals:

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0'
npm run dev
```

```powershell
Set-Location 'C:\Users\Aarohan\Desktop\RYTHU-DIRECT-2.0\client'
npm run dev
```

The API does not execute migrations automatically. Market prices are marked as demo until verified rates are entered by an admin.
