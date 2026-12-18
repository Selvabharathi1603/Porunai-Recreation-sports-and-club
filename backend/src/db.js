import path from "node:path";
import dotenv from "dotenv";
import { Pool } from "pg";
const envFile = process.env.APP_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: path.resolve(process.cwd(), envFile) });
if (!process.env.DATABASE_URL) {
    throw new Error(`DATABASE_URL is missing in ${envFile}`);
}
export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
export async function query(text, params) {
    return pool.query(text, params);
}
