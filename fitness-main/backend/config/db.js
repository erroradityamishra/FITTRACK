import mongoose from "mongoose";

// Builds the connection string from either MONGODB_URI (full string) or
// MONGODB_USERNAME + MONGODB_PASSWORD + MONGODB_HOST (credentials are URL-encoded).
export function getMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;

  const { MONGODB_USERNAME, MONGODB_PASSWORD, MONGODB_HOST } = process.env;
  if (MONGODB_USERNAME && MONGODB_PASSWORD && MONGODB_HOST) {
    const user = encodeURIComponent(MONGODB_USERNAME);
    const pass = encodeURIComponent(MONGODB_PASSWORD);
    return `mongodb+srv://${user}:${pass}@${MONGODB_HOST}/?retryWrites=true&w=majority`;
  }
  return null;
}

// Cache the connection on globalThis so hot reloads and Vercel warm invocations reuse it.
const cache = globalThis.__fittrackMongo ?? (globalThis.__fittrackMongo = { conn: null, promise: null });

export async function connectDB() {
  if (cache.conn) return cache.conn;

  const uri = getMongoUri();
  if (!uri) {
    const error = new Error(
      "Database is not configured. Set MONGODB_URI (or MONGODB_USERNAME, MONGODB_PASSWORD and MONGODB_HOST) in your environment.",
    );
    error.code = "DATABASE_CONFIG_MISSING";
    throw error;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || "fittrack",
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
