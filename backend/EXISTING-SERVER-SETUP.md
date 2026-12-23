# Existing PostgreSQL hosting without Supabase

Local code changes
- Production browser requests no longer default to localhost.
- BACKEND_URL in frontend configuration enables same-origin /api and /uploads forwarding.
- Backend UPLOADS_DIR supports a persistent directory on your existing server.
- Database initialization failure returns HTTP 503 instead of continuing with a broken connection.

Required configuration, after confirming the existing server
Frontend build environment
BACKEND_URL = the existing backend server origin.
Remove a localhost NEXT_PUBLIC_API_URL from the production build environment.
Rebuild the frontend after setting BACKEND_URL. It is evaluated by Next.js configuration.
Do not point BACKEND_URL at the frontend itself; that would create a forwarding loop.

Existing backend
Keep the existing DATABASE_URL pointing at the intended PostgreSQL database.
Set CORS_ORIGIN to the frontend origin if browser requests go directly to this backend.
Set UPLOADS_DIR to a persistent server directory and copy the current uploaded files into it.
Leave SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY unset for filesystem uploads.
Supabase is not required for PostgreSQL connections.

Data and media
A local database is not automatically synchronized with the server.
Back up both databases before transferring data. Do not overwrite a database that already contains live bookings.
A separate migration should transfer existing CMS records only after identifying source and destination.
Preserve /uploads relative paths when copying uploaded media.
This change does not transfer data or files and does not configure a hosting account.

Verification completed locally
Backend TypeScript check.
Four production/development API address cases.
Hosted site untouched. No database changes or data migration.
The existing backend origin and PostgreSQL location still need confirmation.
