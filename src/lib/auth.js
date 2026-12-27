import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is missing in .env.local");
}

const globalForMongo = globalThis;
const client = globalForMongo.__bechedawMongoClient || new MongoClient(mongoUri);
if (!globalForMongo.__bechedawMongoClient) {
  globalForMongo.__bechedawMongoClient = client;
}

const db = client.db(process.env.MONGODB_DB_NAME || "bechedaw");

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },
  plugins: [jwt()],
});