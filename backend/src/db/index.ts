import path from "node:path";
import dotenv from "dotenv";
import { Pool, QueryResultRow } from "pg";

const envFile = process.env.APP_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

if (!process.env.DATABASE_URL) {
  throw new Error(`DATABASE_URL is missing in ${envFile}`);
}

const dbUrl = process.env.DATABASE_URL;
const isLocalDb = /localhost|127\.0\.0\.1/i.test(dbUrl);

export const pool = new Pool({
  connectionString: dbUrl,
  ssl: isLocalDb ? undefined : { rejectUnauthorized: false },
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
