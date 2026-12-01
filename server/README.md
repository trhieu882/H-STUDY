# H-STUDY backend

NestJS API for H-STUDY. The backend is independent of the Vite frontend.

## Local setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` for a local PostgreSQL database.
2. Install dependencies with `npm install`.
3. Generate the Prisma client with `npm run prisma:generate`.
4. Create the initial schema with `npx prisma migrate dev --name init`.
5. Set `BOOTSTRAP_ADMIN_EMAIL` and a strong `BOOTSTRAP_ADMIN_PASSWORD` in the environment, then run `npm run admin:bootstrap` once.
6. Start the API with `npm run start:dev`.

The health endpoint is `GET /api/health`. Authentication endpoints are:

- `POST /api/auth/register` creates a STUDENT account only and starts a session.
- `POST /api/auth/login` starts a session for an existing account.
- `POST /api/auth/logout` revokes the current session.
- `GET /api/auth/me` returns the current user for an active session.

The browser frontend sends credentials with the HttpOnly session cookie. Set `FRONTEND_ORIGIN` to the exact frontend origin when it differs from `http://localhost:5173`. Existing home, exam-library, exam-room, and tutor routes remain public; authentication is not required to browse them. Account management at `/api/users` requires an active ADMIN session.

The bootstrap command does not create an HTTP endpoint and refuses to run when an admin already exists. Never commit `.env` or use the example database credentials outside local development.

## Practice material files

The local development API stores uploaded files in `PRIVATE_STORAGE_DIR` (default: `server/private-storage` when started from this directory). This directory is not served as static content and is git-ignored. Uploads are limited to 25 MB and accept PDF/DOCX signatures and MIME types. For production, configure private object storage and malware scanning before accepting untrusted uploads.

`GET /api/practice-materials` and its detail route are public and list only published materials. Authenticated users can list their own active, unexpired paid-material grants through `GET /api/practice-materials/purchased`. `GET /api/practice-materials/:id/preview` streams the published PDF/DOCX for inline viewing, including paid materials. `GET /api/practice-materials/:id/file` allows free downloads and requires an authenticated Admin or an active, unexpired `FileAccessGrant` for paid downloads. Admins manage grants under `/api/admin/practice-materials/:id/grants`; the grant should only be issued after confirming a transaction outside this application. A browser preview must deliver the document to the browser, so it cannot technically prevent screenshots or saving the preview content.

Admin upload and material deletion routes are under `/api/admin/practice-materials`; deleting a material also removes its cart items and access grants. Its stored file is deleted when no exam/document job still references it. Cart routes require an authenticated account. The cart checkout button is a UI placeholder: payment processing and automatic grant issuance are not implemented. Subjects are publicly listed at `/api/subjects`; Admins can create and delete them at `/api/admin/subjects`. Deletion is refused while any practice material still uses that subject.
