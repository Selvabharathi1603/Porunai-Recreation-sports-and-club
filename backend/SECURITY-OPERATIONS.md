# Security operations

## Production configuration

Set separate, random `JWT_SECRET` and `OTP_HMAC_SECRET` values of at least 32 characters. Production startup rejects missing or identical values. Changing signing keys invalidates existing sessions. Set `NODE_ENV=production` and list exact frontend origins in `CORS_ORIGIN`.

Set `TRUST_PROXY_HOPS` only to the verified number of trusted proxy hops. Without it, requests behind a proxy may share the proxy's rate limit. Never expose the backend directly if relying on a trusted proxy.

Remote PostgreSQL connections verify TLS certificates. Supply `DATABASE_CA_CERT` if the provider requires a private CA. Check the provider's connection string and SSL options before deployment. Use a restricted database role and restrict network access in the database provider.

Set `REVALIDATE_SECRET` on the frontend and supply it to authorized revalidation callers. Configure a bootstrap `SUPER_ADMIN_KEY` only when creating the initial Super Admin, then remove it from the deployment. Keep credentials in the hosting secret manager.

## Backups

The `npm run backup:encrypted` command in the backend directory creates an AES-256-GCM encrypted PostgreSQL custom-format dump. It requires a compatible `pg_dump` executable and the following environment variables:

- `BACKUP_DATABASE_URL` for the database to back up
- `BACKUP_DIRECTORY` for an absolute directory outside the project
- `BACKUP_ENCRYPTION_KEY` for a base64-encoded random 32-byte key

Schedule this command daily in the hosting environment or enable the database provider's managed backups. Store the encryption key separately from the backups. Copy encrypted backups to protected off-site storage, configure retention and failure alerts, and periodically test restoration in an isolated database. The script does not schedule jobs, delete old backups, or restore data.

The file contains the eight-byte `PORUNAI1` marker, a 12-byte IV, ciphertext, and a final 16-byte GCM authentication tag. Decrypt and authenticate it before passing the resulting custom-format dump to `pg_restore`.

## Deployment checks

Apply migrations through the normal application startup process. Verify trusted proxy settings, HTTPS, cookie behavior, admin login, rate limiting, database TLS and backup restoration in staging. Payment and external webhooks remain unavailable until their credentials and integrations are configured. Do not reset production data.
