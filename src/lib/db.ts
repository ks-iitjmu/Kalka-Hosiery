import mongoose from "mongoose";
import { required } from "./env";

/**
 * Cached Mongoose connection.
 *
 * Next.js hot-reloads modules in dev and reuses warm lambdas in production, so
 * a naive `mongoose.connect()` at module scope opens a new pool on every reload
 * and exhausts the Atlas connection limit. We stash the connection (and the
 * in-flight promise, so concurrent callers share one attempt) on globalThis,
 * which survives both.
 */

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as {
  _mongoose?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose._mongoose ?? {
  conn: null,
  promise: null,
};
globalForMongoose._mongoose = cache;

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(required("MONGODB_URI"), {
      bufferCommands: false,
      // Surface a clear error instead of hanging for 30s on a bad URI
      serverSelectionTimeoutMS: 10_000,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Clear the failed promise so the next request retries instead of
    // permanently rejecting with the same cached failure.
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
