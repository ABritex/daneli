import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

// The database denies writes. Keep mutation and arbitrary SQL methods out of callers too.
type PortfolioDb = Pick<NeonHttpDatabase, "select">;
let db: PortfolioDb | undefined;

export function getDb(): PortfolioDb {
    if (db) return db;
    const url = process.env.DATABASE_URL;
    if (!url || new URL(url).username !== "dan_eli_reader") {
        throw new Error("The portfolio requires a dan_eli_reader DATABASE_URL.");
    }
    const client = drizzle({ client: neon(url) });
    db = { select: client.select.bind(client) };
    return db;
}
