import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

// Create the database connection
const client = createClient({
  url: process.env.DATABASE_URL || "file:./data/app.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });

// Export all schema for easy access
export * from "./schema";
