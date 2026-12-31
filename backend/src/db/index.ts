import path from "node:path";
import dotenv from "dotenv";
import { Pool, QueryResultRow } from "pg";

const envFile = process.env.APP_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

if (!process.env.DATABASE_URL) {
  throw new Error(`DATABASE_URL is missing in ${envFile}`);
}

const parsedDbUrl = new URL(process.env.DATABASE_URL);
const isLocalDb = ["localhost", "127.0.0.1", "[::1]"].includes(parsedDbUrl.hostname);
// pg's connection-string SSL options can override the explicit TLS settings.
if (!isLocalDb) {
  for (const option of ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert", "sslaccept"]) {
    parsedDbUrl.searchParams.delete(option);
  }
}

export const pool = new Pool({
  connectionString: parsedDbUrl.toString(),
  ssl: isLocalDb
    ? undefined
    : process.env.DATABASE_CA_CERT
      ? {
          rejectUnauthorized: true,
          ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n"),
        }
      : {
          rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === "true",
        },
  max: process.env.VERCEL ? 10 : 50,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 25_000,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}
