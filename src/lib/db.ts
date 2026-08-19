import "server-only";
import mongoose from "mongoose";
import { env } from "@/config/env";

/**
 * Cached global Mongoose connection. Next.js hot-reload (dev) and serverless
 * re-invocation (prod) would otherwise open a new connection on every module
 * reload and exhaust the pool. We memoize the connection promise on `global`.
 */
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = global as unknown as { _mongoose?: MongooseCache };
const cached: MongooseCache = globalForMongoose._mongoose ?? { conn: null, promise: null };
globalForMongoose._mongoose = cached;

const CONNECTED = 1; // mongoose.ConnectionStates.connected

/**
 * Tuned for serverless, where an instance is frozen between requests: sockets it
 * left open go stale, and Atlas silently reaps them. Timeouts are deliberately far
 * below the platform's request budget so a bad connection fails fast and the next
 * request retries, instead of holding the user on a spinner for a minute.
 */
const CONNECT_OPTIONS = {
  appName: "sunday-workspace",
  // Queue a query through a brief reconnect rather than throwing at it, but never
  // let a request hang on the queue.
  bufferCommands: true,
  bufferTimeoutMS: 10_000,
  serverSelectionTimeoutMS: 10_000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 45_000,
  // Reap sockets a frozen instance left behind before the driver hands one out.
  maxIdleTimeMS: 60_000,
  // Each concurrent instance keeps its own pool; a large pool per instance is how a
  // handful of them exhaust the cluster's connection ceiling.
  minPoolSize: 0,
  maxPoolSize: 5,
  retryReads: true,
  retryWrites: true,
} as const;

export async function connectDb(): Promise<typeof mongoose> {
  // readyState rather than a cached flag: a socket can die while `conn` is still
  // truthy (instance frozen mid-request, Atlas idle reap, failover), and returning
  // that stale handle sends every query at a dead socket.
  if (cached.conn && mongoose.connection.readyState === CONNECTED) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(env.MONGODB_URI, CONNECT_OPTIONS);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Never leave a rejected promise memoized. Without this the first failed connect
    // poisons the instance: every later call re-awaits the same rejection and the app
    // stays broken until the instance is recycled.
    cached.promise = null;
    cached.conn = null;
    throw err;
  }

  return cached.conn;
}
