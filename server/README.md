# H-STUDY backend

NestJS API for H-STUDY. The backend is independent of the Vite frontend.

## Local setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` for a local PostgreSQL database.
2. Install dependencies with `npm install`.
3. Generate the Prisma client with `npm run prisma:generate`.
4. Create the initial schema with `npx prisma migrate dev --name init`.
5. Set `BOOTSTRAP_ADMIN_EMAIL` and a strong `BOOTSTRAP_ADMIN_PASSWORD` in the environment, then run `npm run admin:bootstrap` once.
6. Start the API with `npm run start:dev`.

The health endpoint is `GET /api/health`. Authentication endpoints are `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Account management at `/api/users` requires an active ADMIN session.

The bootstrap command does not create an HTTP endpoint and refuses to run when an admin already exists. Never commit `.env` or use the example database credentials outside local development.
