import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy apps/web/.env.example to apps/web/.env.local.");

/** One connection pool per server process (kept across hot reloads in dev). */
const globalForDb = globalThis as unknown as { mysqlPool?: mysql.Pool };
const pool = globalForDb.mysqlPool ?? mysql.createPool({ uri: url, connectionLimit: 10, timezone: "Z" });
if (process.env.NODE_ENV !== "production") globalForDb.mysqlPool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
