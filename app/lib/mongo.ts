import { MongoClient } from "mongodb";

// One client per server instance (reused across hot reloads in dev and across requests in serverless).
// The client connects lazily on first query, so a missing MONGODB_URI never breaks `next build`.
const g = globalThis as unknown as { _eegMongo?: MongoClient };
const client = (g._eegMongo ??= new MongoClient(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017"));

export const db = client.db(process.env.MONGODB_DB || undefined);
