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

export async function connectDb(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(env.MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
